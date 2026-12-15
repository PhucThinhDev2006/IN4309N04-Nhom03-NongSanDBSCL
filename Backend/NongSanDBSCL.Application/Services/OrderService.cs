using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;
using NongSanDBSCL.Domain.Pricing;

namespace NongSanDBSCL.Application.Services;

public sealed class OrderService(
    IOrderRepository orders,
    IHarvestBatchRepository batches,
    IProductModerationRepository products,
    ICooperativeRepository coops,
    IReviewRepository reviews,
    IShippingFeeStrategy shipping,
    ICommissionPolicy commission,
    IUnitOfWork uow)
{
    public async Task<(OrderResponse Order, bool IsDuplicate)> PlaceOrderAsync(
        Guid customerId, string idempotencyKey, PlaceOrderRequest req, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey))
        {
            throw new DomainException("Thiếu header Idempotency-Key.");
        }
        if (req.Items is null || req.Items.Count == 0)
        {
            throw new DomainException("Đơn hàng phải có ít nhất 1 sản phẩm.");
        }

        // 1. Chống bấm mua 2 lần: trùng khóa Idempotency-Key -> trả lại đúng đơn cũ, không trừ kho lần 2
        var existing = await orders.GetByIdempotencyKeyAsync(customerId, idempotencyKey.Trim(), ct);
        if (existing is not null)
        {
            return (ToResponse(existing), true);
        }

        // Gộp dòng trùng BatchId & sắp xếp tăng dần để chống Deadlock khi 2 đơn cùng mua nhiều lô
        var grouped = req.Items
            .GroupBy(i => i.BatchId)
            .Select(g => (BatchId: g.Key, Quantity: g.Sum(x => x.Quantity)))
            .OrderBy(x => x.BatchId)
            .ToList();

        Order? created = null;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // 2. Bọc toàn bộ trừ kho + tạo đơn trong 1 Transaction nguyên tử
        await uow.ExecuteInTransactionAsync(async token =>
        {
            var orderItems = new List<OrderItem>();

            foreach (var (batchId, qty) in grouped)
            {
                if (qty <= 0)
                {
                    throw new DomainException("Số lượng đặt phải lớn hơn 0.");
                }

                var batch = await batches.GetByIdAsync(batchId, token)
                    ?? throw new DomainException($"Không tìm thấy lô hàng '{batchId}'.");
                var product = await products.GetByIdAsync(batch.ProductId, token)
                    ?? throw new DomainException("Không tìm thấy sản phẩm.");
                var cert = await products.GetLatestCertAsync(product.Id, token);

                if (product.ApprovalStatus != ApprovalStatus.Approved || cert is null || !cert.IsValidOn(today))
                {
                    throw new DomainException($"Sản phẩm '{product.Name}' hiện không đủ điều kiện chứng nhận để bán.");
                }

                // 3. Chống âm kho & Race Condition khi tồn kho còn 1:
                // Người bấm trước nhận true; người thứ 2 nhận false -> ném ConflictException (409) & rollback toàn bộ
                var deducted = await batches.TryDeductStockAtomicAsync(batchId, qty, token);
                if (!deducted)
                {
                    throw new ConflictException($"Lô hàng '{batch.BatchCode}' đã hết hàng hoặc không đủ số lượng.");
                }

                orderItems.Add(OrderItem.Create(batch.Id, product.Id, qty, product.UnitPrice));
            }

            var subtotal = orderItems.Sum(i => i.UnitPrice * i.Quantity);
            var shipFee = shipping.Calculate(subtotal, req.IsWithinMekongDelta);
            var commFee = commission.Calculate(subtotal);

            created = Order.Create(customerId, idempotencyKey, req.ShippingAddress, shipFee, commFee, orderItems);
            await orders.AddAsync(created, token);
        }, ct);

        return (ToResponse(created!), false);
    }

    public async Task<IReadOnlyList<OrderResponse>> GetMyOrdersAsync(Guid customerId, OrderStatus? status, CancellationToken ct = default) =>
        (await orders.GetByCustomerAsync(customerId, status, ct)).Select(ToResponse).ToList();

    public async Task CancelMyOrderAsync(Guid customerId, Guid orderId, CancellationToken ct = default)
    {
        var order = await orders.GetWithItemsAsync(orderId, ct)
            ?? throw new DomainException("Không tìm thấy đơn hàng.");

        if (order.CustomerId != customerId)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền hủy đơn hàng của người khác.");
        }

        // Hủy đơn + hoàn tồn kho nguyên tử trong cùng 1 Transaction
        await uow.ExecuteInTransactionAsync(async token =>
        {
            order.Cancel(); // Chỉ cho hủy khi Pending
            foreach (var item in order.Items)
                await batches.RestoreStockAtomicAsync(item.BatchId, item.Quantity, token);
        }, ct);
    }

    public async Task<IReadOnlyList<OrderResponse>> GetCoopOrdersAsync(Guid ownerUserId, OrderStatus? status, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct)
            ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");
        return (await orders.GetByCooperativeAsync(coop.Id, status, ct)).Select(ToResponse).ToList();
    }

    public async Task AdvanceOrderStatusAsync(Guid ownerUserId, Guid orderId, OrderStatus nextStatus, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct)
            ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");

        if (!await orders.BelongsToCooperativeAsync(orderId, coop.Id, ct))
        {
            throw new UnauthorizedAccessException("Bạn không có quyền xử lý đơn hàng không thuộc Hợp tác xã mình.");
        }

        var order = await orders.GetByIdAsync(orderId, ct)
            ?? throw new DomainException("Không tìm thấy đơn hàng.");

        switch (nextStatus)
        {
            case OrderStatus.Confirmed: order.Confirm(); break;
            case OrderStatus.Shipping: order.StartShipping(); break;
            case OrderStatus.Completed: order.Complete(); break;
            default: throw new DomainException("Trạng thái chuyển đổi không hợp lệ.");
        }

        await uow.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<OrderResponse>> GetAllOrdersForAdminAsync(OrderStatus? status, CancellationToken ct = default) =>
        (await orders.GetAllReadOnlyAsync(status, ct)).Select(ToResponse).ToList();
    private static OrderResponse ToResponse(Order o) => new(
        o.Id, o.Status.ToString(), o.ShippingAddress,
        o.Subtotal, o.ShippingFee, o.CommissionFee, o.TotalAmount, o.CreatedAt,
        o.Items.Select(i => new OrderItemResponse(i.BatchId, i.ProductId, i.Quantity, i.UnitPrice)).ToList());
    
        public async Task<Guid> CreateReviewAsync(Guid customerId, Guid orderId, CreateReviewRequest req, CancellationToken ct = default)
    {
        var order = await orders.GetWithItemsAsync(orderId, ct)
            ?? throw new DomainException("Không tìm thấy đơn hàng.");

        if (order.CustomerId != customerId)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền đánh giá đơn hàng của người khác.");
        }

        if (!order.Items.Any(i => i.ProductId == req.ProductId))
        {
            throw new DomainException("Sản phẩm này không thuộc đơn hàng của bạn.");
        }

        if (await reviews.ExistsAsync(orderId, req.ProductId, ct))
        {
            throw new DomainException("Bạn đã đánh giá sản phẩm này trong đơn hàng rồi.");
        }

        // Review.Create tự kiểm tra order.Status == Completed và rating 1..5
        var review = Review.Create(orderId, req.ProductId, customerId, req.Rating, req.Comment, order.Status);
        await reviews.AddAsync(review, ct);
        await uow.SaveChangesAsync(ct);
        return review.Id;
    }

    public async Task<IReadOnlyList<ReviewResponse>> GetProductReviewsAsync(Guid productId, CancellationToken ct = default) =>
        (await reviews.GetByProductAsync(productId, ct))
            .Select(r => new ReviewResponse(r.Id, r.ProductId, r.CustomerId, r.Rating, r.Comment, r.CreatedAt))
            .ToList();
}