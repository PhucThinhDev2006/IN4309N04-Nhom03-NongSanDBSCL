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

    private static OrderResponse ToResponse(Order o) => new(
        o.Id, o.Status.ToString(), o.ShippingAddress,
        o.Subtotal, o.ShippingFee, o.CommissionFee, o.TotalAmount, o.CreatedAt,
        o.Items.Select(i => new OrderItemResponse(i.BatchId, i.ProductId, i.Quantity, i.UnitPrice)).ToList());
}