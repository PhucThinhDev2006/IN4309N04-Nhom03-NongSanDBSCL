using NongSanDBSCL.Domain.Exceptions;

namespace NongSanDBSCL.Domain.Pricing;

public interface IShippingFeeStrategy
{
    decimal Calculate(decimal subtotal, bool isWithinMekongDelta);
}

public sealed class MekongShippingFeeStrategy(
    decimal inRegionFee = 20_000m, // Cước nội vùng 13 tỉnh ĐBSCL
    decimal outRegionFee = 35_000m, // Cước giao ngoại tỉnh ngoài ĐBSCL
    decimal freeShipThreshold = 500_000m) : IShippingFeeStrategy // Ngưỡng miễn phí vận chuyển (đơn từ 500.000đ trở lên).
{
    public decimal Calculate(decimal subtotal, bool isWithinMekongDelta)
    {
        if (subtotal < 0)
        {
            throw new DomainException("Tổng tiền hàng không được âm.");
        }
        if (subtotal >= freeShipThreshold)
        {
            return 0m;
        }
        return isWithinMekongDelta ? inRegionFee : outRegionFee;
    }
}

public interface ICommissionPolicy
{
    decimal Calculate(decimal subtotal);
}

public sealed class StandardCommissionPolicy : ICommissionPolicy
{
    private readonly decimal _rate;

    public StandardCommissionPolicy(decimal rate = 0.05m) // Lưu tỷ lệ hoa hồng (mặc định 5% = 0.05m).
    {
        if (rate is < 0m or > 1m)
        {
            throw new DomainException("Tỷ lệ hoa hồng phải nằm trong khoảng 0 đến 1.");
        }
        _rate = rate;
    }

    public decimal Calculate(decimal subtotal)
    {
        if (subtotal < 0) 
        {
            throw new DomainException("Tổng tiền hàng không được âm.");
        }
        return Math.Round(subtotal * _rate, 0, MidpointRounding.AwayFromZero);
    }
}