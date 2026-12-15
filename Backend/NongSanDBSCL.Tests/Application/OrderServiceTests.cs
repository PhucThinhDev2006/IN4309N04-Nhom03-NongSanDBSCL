using Moq;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;
using NongSanDBSCL.Domain.Pricing;

namespace NongSanDBSCL.Tests.Application;

public sealed class OrderServiceTests
{
    private readonly Mock<IOrderRepository> _orders = new();
    private readonly Mock<IHarvestBatchRepository> _batches = new();
    private readonly Mock<IProductModerationRepository> _products = new();
    private readonly Mock<ICooperativeRepository> _coops = new();
    private readonly Mock<IReviewRepository> _reviews = new();
    private readonly Mock<IUnitOfWork> _uow = new();

    private OrderService CreateService()
    {
        // Cho ExecuteInTransactionAsync chạy thẳng lambda bên trong khi Unit Test
        _uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task>, CancellationToken>((action, ct) => action(ct));

        return new OrderService(
            _orders.Object, _batches.Object, _products.Object, _coops.Object, _reviews.Object,
            new MekongShippingFeeStrategy(), new StandardCommissionPolicy(0.05m), _uow.Object);
    }

    [Fact]
    public async Task PlaceOrder_DuplicateIdempotencyKey_ReturnsExistingWithoutDeductingStock()
    {
        var customerId = Guid.NewGuid();
        var existing = Order.Create(customerId, "key-1", "Cần Thơ", 20_000m, 5_000m,
            [OrderItem.Create(Guid.NewGuid(), Guid.NewGuid(), 1, 100_000m)]);
        _orders.Setup(o => o.GetByIdempotencyKeyAsync(customerId, "key-1", default)).ReturnsAsync(existing);

        var req = new PlaceOrderRequest("Cần Thơ", true, [new PlaceOrderItemRequest(Guid.NewGuid(), 1)]);
        var (res, isDuplicate) = await CreateService().PlaceOrderAsync(customerId, "key-1", req);

        Assert.True(isDuplicate);
        Assert.Equal(existing.Id, res.OrderId);
        // Tuyệt đối không trừ kho và không tạo đơn lần 2
        _batches.Verify(b => b.TryDeductStockAtomicAsync(It.IsAny<Guid>(), It.IsAny<int>(), It.IsAny<CancellationToken>()), Times.Never);
        _orders.Verify(o => o.AddAsync(It.IsAny<Order>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task PlaceOrder_StockTakenByConcurrentBuyer_ThrowsConflictException()
    {
        var product = Product.Create(Guid.NewGuid(), "Xoài", 100_000m);
        product.Approve(Guid.NewGuid());
        var cert = Certification.Create(product.Id, CertificationType.VietGAP, "VG-1", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)), "/c.pdf");
        var batch = HarvestBatch.Create(product.Id, "XOAI-1", "He2026", 1);

        _batches.Setup(b => b.GetByIdAsync(batch.Id, default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);
        _products.Setup(p => p.GetLatestCertAsync(product.Id, default)).ReturnsAsync(cert);
        // Người thứ nhất đã lấy sản phẩm cuối cùng -> SQL Server trả false
        _batches.Setup(b => b.TryDeductStockAtomicAsync(batch.Id, 1, default)).ReturnsAsync(false);

        var req = new PlaceOrderRequest("Cần Thơ", true, [new PlaceOrderItemRequest(batch.Id, 1)]);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().PlaceOrderAsync(Guid.NewGuid(), "key-2", req));
        _orders.Verify(o => o.AddAsync(It.IsAny<Order>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task PlaceOrder_ValidRequest_DeductsStockAndAppliesStrategies()
    {
        var product = Product.Create(Guid.NewGuid(), "Xoài", 100_000m);
        product.Approve(Guid.NewGuid());
        var cert = Certification.Create(product.Id, CertificationType.VietGAP, "VG-1", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)), "/c.pdf");
        var batch = HarvestBatch.Create(product.Id, "XOAI-2", "He2026", 10);

        _batches.Setup(b => b.GetByIdAsync(batch.Id, default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);
        _products.Setup(p => p.GetLatestCertAsync(product.Id, default)).ReturnsAsync(cert);
        _batches.Setup(b => b.TryDeductStockAtomicAsync(batch.Id, 2, default)).ReturnsAsync(true);

        var req = new PlaceOrderRequest("Đồng Tháp", IsWithinMekongDelta: true, [new PlaceOrderItemRequest(batch.Id, 2)]);
        var (res, isDuplicate) = await CreateService().PlaceOrderAsync(Guid.NewGuid(), "key-3", req);

        Assert.False(isDuplicate);
        Assert.Equal(200_000m, res.Subtotal);
        Assert.Equal(20_000m, res.ShippingFee);
        Assert.Equal(10_000m, res.CommissionFee);
        Assert.Equal(220_000m, res.TotalAmount);
        _orders.Verify(o => o.AddAsync(It.IsAny<Order>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CancelMyOrder_PendingOrder_CancelsAndRestoresStock()
    {
        var customerId = Guid.NewGuid();
        var batchId = Guid.NewGuid();
        var order = Order.Create(customerId, "key-4", "Cần Thơ", 20_000m, 5_000m,
            [OrderItem.Create(batchId, Guid.NewGuid(), 3, 50_000m)]);
        _orders.Setup(o => o.GetWithItemsAsync(order.Id, default)).ReturnsAsync(order);

        await CreateService().CancelMyOrderAsync(customerId, order.Id);

        Assert.Equal(OrderStatus.Cancelled, order.Status);
        _batches.Verify(b => b.RestoreStockAtomicAsync(batchId, 3, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CancelMyOrder_OtherCustomer_ThrowsUnauthorizedAccess()
    {
        var order = Order.Create(Guid.NewGuid(), "key-5", "Cần Thơ", 20_000m, 5_000m,
            [OrderItem.Create(Guid.NewGuid(), Guid.NewGuid(), 1, 50_000m)]);
        _orders.Setup(o => o.GetWithItemsAsync(order.Id, default)).ReturnsAsync(order);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            CreateService().CancelMyOrderAsync(Guid.NewGuid(), order.Id));
    }

    [Fact]
    public async Task CreateReview_AlreadyReviewed_ThrowsDomainException()
    {
        var customerId = Guid.NewGuid();
        var productId = Guid.NewGuid();
        var order = Order.Create(customerId, "key-6", "Cần Thơ", 20_000m, 5_000m,
            [OrderItem.Create(Guid.NewGuid(), productId, 1, 50_000m)]);
        order.Confirm(); order.StartShipping(); order.Complete();

        _orders.Setup(o => o.GetWithItemsAsync(order.Id, default)).ReturnsAsync(order);
        _reviews.Setup(r => r.ExistsAsync(order.Id, productId, default)).ReturnsAsync(true);

        await Assert.ThrowsAsync<DomainException>(() =>
            CreateService().CreateReviewAsync(customerId, order.Id, new CreateReviewRequest(productId, 5, "Tốt")));
    }
}