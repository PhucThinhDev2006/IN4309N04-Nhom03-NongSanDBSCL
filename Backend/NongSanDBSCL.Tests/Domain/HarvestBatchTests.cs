using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;

namespace NongSanDBSCL.Tests.Domain;

public sealed class HarvestBatchTests
{
    [Fact]
    public void SealAndHarvest_BeforeQuarantineEnds_ThrowsDomainException()
    {
        // Arrange: phun thuốc ngày 01/05, cách ly 14 ngày -> an toàn từ 15/05
        var batch = HarvestBatch.Create(Guid.NewGuid(), "XOAI-01", "VuHe2026", 100);
        batch.AddLog(LogActivityType.Pesticide, new DateOnly(2026, 5, 1), 14, "Phun thuốc sinh học");

        // Act & Assert: thu hoạch sớm ngày 10/05 phải bị chặn
        Assert.Throws<DomainException>(() => batch.SealAndHarvest(new DateOnly(2026, 5, 10)));
    }

    [Fact]
    public void SealAndHarvest_OnSafeDate_SealsAndGeneratesQrCode()
    {
        // Arrange
        var batch = HarvestBatch.Create(Guid.NewGuid(), "xoai-01", "VuHe2026", 100);
        batch.AddLog(LogActivityType.Pesticide, new DateOnly(2026, 5, 1), 14, "Phun thuốc");

        // Act: thu hoạch đúng ngày an toàn 15/05
        batch.SealAndHarvest(new DateOnly(2026, 5, 15));

        // Assert
        Assert.Equal(BatchStatus.Sealed, batch.Status);
        Assert.Equal("QR-XOAI-01", batch.QrCode);
    }

    [Fact]
    public void AddLog_AfterBatchSealed_ThrowsDomainException()
    {
        // Arrange: lô đã chốt
        var batch = HarvestBatch.Create(Guid.NewGuid(), "LUA-01", "DongXuan2026", 50);
        batch.SealAndHarvest(new DateOnly(2026, 5, 15));

        // Act & Assert: cố ghi thêm nhật ký phải bị chặn (bất biến)
        Assert.Throws<DomainException>(() =>batch.AddLog(LogActivityType.Watering, new DateOnly(2026, 5, 16), 0, "Ghi bù"));
    }

    [Fact]
    public void EnsureCanDelete_OnlyAllowedWhenDraftAndNoOrders()
    {
        // Arrange
        var batch = HarvestBatch.Create(Guid.NewGuid(), "CAM-01", "VuThu2026", 20);

        // Act & Assert: Draft + chưa có đơn -> hợp lệ (không ném lỗi)
        batch.EnsureCanDelete(hasOrders: false);

        // Đã có đơn -> chặn
        Assert.Throws<DomainException>(() => batch.EnsureCanDelete(hasOrders: true));

        // Đã ghi nhật ký (chuyển Growing) -> chặn
        batch.AddLog(LogActivityType.Planting, new DateOnly(2026, 4, 1), 0, "Xuống giống");
        Assert.Throws<DomainException>(() => batch.EnsureCanDelete(hasOrders: false));
    }

    [Fact]
    public void DeductStock_MoreThanAvailable_ThrowsDomainException()
    {
        // Arrange: lô đang mở bán còn 5 kg
        var batch = HarvestBatch.Create(Guid.NewGuid(), "BUOI-01", "VuHe2026", 5);
        batch.SealAndHarvest(new DateOnly(2026, 5, 15));
        batch.PublishForSale();

        // Act & Assert: đặt 6 kg -> chống âm tồn kho
        Assert.Throws<DomainException>(() => batch.DeductStock(6));
    }

    [Fact]
    public void DeductStock_ExactRemaining_SetsStatusToSoldOut()
    {
        // Arrange: lô còn đúng 1 sản phẩm cuối cùng
        var batch = HarvestBatch.Create(Guid.NewGuid(), "BUOI-02", "VuHe2026", 1);
        batch.SealAndHarvest(new DateOnly(2026, 5, 15));
        batch.PublishForSale();

        // Act
        batch.DeductStock(1);

        // Assert
        Assert.Equal(0, batch.AvailableQuantity);
        Assert.Equal(BatchStatus.SoldOut, batch.Status);
    }
}