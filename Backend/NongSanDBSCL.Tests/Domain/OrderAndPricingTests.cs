using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Pricing;

namespace NongSanDBSCL.Tests.Domain;

public sealed class OrderAndPricingTests
{
    [Theory]
    [InlineData(100_000, true, 20_000)]   // Nội vùng ĐBSCL
    [InlineData(100_000, false, 35_000)]  // Ngoại tỉnh
    [InlineData(500_000, false, 0)]       // Đạt ngưỡng freeship
    public void ShippingStrategy_CalculatesExpectedFee(decimal subtotal, bool inMekong, decimal expected)
    {
        // Arrange
        var strategy = new MekongShippingFeeStrategy();

        // Act
        var fee = strategy.Calculate(subtotal, inMekong);

        // Assert
        Assert.Equal(expected, fee);
    }

    [Theory]
    [InlineData(100_000, 5_000)]
    [InlineData(10_010, 501)] // 500.5 -> làm tròn AwayFromZero thành 501đ
    public void CommissionPolicy_CalculatesRoundedVnd(decimal subtotal, decimal expected)
    {
        // Arrange
        var policy = new StandardCommissionPolicy(0.05m);

        // Act
        var commission = policy.Calculate(subtotal);

        // Assert
        Assert.Equal(expected, commission);
    }

    [Fact]
    public void Order_ComputesTotalAndCooperativeNetRevenue()
    {
        // Arrange
        var item = OrderItem.Create(Guid.NewGuid(), Guid.NewGuid(), quantity: 2, unitPrice: 100_000m);

        // Act: Subtotal = 200k, Ship = 20k, Hoa hồng 5% = 10k
        var order = Order.Create(Guid.NewGuid(), "idem-key-01", "Cần Thơ", 20_000m, 10_000m, [item]);

        // Assert
        Assert.Equal(200_000m, order.Subtotal);
        Assert.Equal(220_000m, order.TotalAmount);
        Assert.Equal(190_000m, order.CooperativeNetRevenue);
    }

    [Fact]
    public void Order_Cancel_ThrowsWhenAlreadyConfirmed()
    {
        // Arrange
        var item = OrderItem.Create(Guid.NewGuid(), Guid.NewGuid(), 1, 50_000m);
        var order = Order.Create(Guid.NewGuid(), "idem-key-02", "Đồng Tháp", 20_000m, 2_500m, [item]);
        order.Confirm();

        // Act & Assert: đơn đã xác nhận không được tự hủy
        Assert.Throws<DomainException>(() => order.Cancel());
    }

    [Fact]
    public void Review_Create_RequiresCompletedOrder()
    {
        // Act & Assert: đơn đang Shipping -> cấm đánh giá
        Assert.Throws<DomainException>(() =>
            Review.Create(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), 5, "Ngon", OrderStatus.Shipping));

        // Đơn đã Completed -> tạo thành công
        var review = Review.Create(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), 5, "Xoài ngọt!", OrderStatus.Completed);
        Assert.Equal(5, review.Rating);
    }
}