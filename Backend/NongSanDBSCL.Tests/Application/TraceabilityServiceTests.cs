using Moq;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.Tests.Application;

public sealed class TraceabilityServiceTests
{
    private readonly Mock<ICooperativeRepository> _coops = new();
    private readonly Mock<IProductModerationRepository> _products = new();
    private readonly Mock<IHarvestBatchRepository> _batches = new();
    private readonly Mock<IRepository<CultivationLog>> _logs = new();
    private readonly Mock<IUnitOfWork> _uow = new();

    private TraceabilityService CreateService() =>
        new(_coops.Object, _products.Object, _batches.Object, _logs.Object, _uow.Object);

    [Fact]
    public async Task DeleteBatch_WhenHasOrders_ThrowsDomainException()
    {
        var ownerId = Guid.NewGuid();
        var coop = Cooperative.Create(ownerId, "HTX A", MekongProvince.DongThap, "Cao Lãnh");
        var product = Product.Create(coop.Id, "Xoài", 60_000m);
        var batch = HarvestBatch.Create(product.Id, "XOAI-01", "He2026", 10);

        _coops.Setup(c => c.GetByOwnerAsync(ownerId, default)).ReturnsAsync(coop);
        _batches.Setup(b => b.GetByIdAsync(batch.Id, default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);
        _batches.Setup(b => b.HasOrdersAsync(batch.Id, default)).ReturnsAsync(true);

        await Assert.ThrowsAsync<DomainException>(() => CreateService().DeleteBatchAsync(ownerId, batch.Id));
    }

    [Fact]
    public async Task AddLog_Pesticide_ReturnsSafeHarvestDateAndInsertsLog()
    {
        var ownerId = Guid.NewGuid();
        var coop = Cooperative.Create(ownerId, "HTX A", MekongProvince.DongThap, "Cao Lãnh");
        var product = Product.Create(coop.Id, "Xoài", 60_000m);
        var batch = HarvestBatch.Create(product.Id, "XOAI-01", "He2026", 50);

        _coops.Setup(c => c.GetByOwnerAsync(ownerId, default)).ReturnsAsync(coop);
        _batches.Setup(b => b.GetWithLogsAsync(batch.Id, default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);

        var res = await CreateService().AddLogAsync(
            ownerId, batch.Id, new AddLogRequest(LogActivityType.Pesticide, new DateOnly(2026, 5, 1), 14, "Phun thuốc"));

        Assert.Equal(new DateOnly(2026, 5, 15), res.SafeHarvestDate);
        Assert.Equal("Growing", res.BatchStatus);
        _logs.Verify(l => l.AddAsync(It.IsAny<CultivationLog>(), default), Times.Once);
    }

    [Fact]
    public async Task SealAndHarvest_BeforeSafeDate_ThrowsDomainException()
    {
        var ownerId = Guid.NewGuid();
        var coop = Cooperative.Create(ownerId, "HTX A", MekongProvince.DongThap, "Cao Lãnh");
        var product = Product.Create(coop.Id, "Xoài", 60_000m);
        var batch = HarvestBatch.Create(product.Id, "XOAI-02", "He2026", 50);
        batch.AddLog(LogActivityType.Pesticide, new DateOnly(2026, 5, 1), 14, "Phun thuốc");

        _coops.Setup(c => c.GetByOwnerAsync(ownerId, default)).ReturnsAsync(coop);
        _batches.Setup(b => b.GetWithLogsAsync(batch.Id, default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);

        await Assert.ThrowsAsync<DomainException>(() =>
            CreateService().SealAndHarvestAsync(ownerId, batch.Id, new HarvestRequest(new DateOnly(2026, 5, 10))));
    }

    [Fact]
    public async Task PublishBatch_UnapprovedProduct_ThrowsDomainException()
    {
        var ownerId = Guid.NewGuid();
        var coop = Cooperative.Create(ownerId, "HTX A", MekongProvince.DongThap, "Cao Lãnh");
        var product = Product.Create(coop.Id, "Xoài chưa duyệt", 60_000m); // Vẫn Pending
        var batch = HarvestBatch.Create(product.Id, "XOAI-03", "He2026", 50);
        batch.SealAndHarvest(new DateOnly(2026, 5, 20));

        _coops.Setup(c => c.GetByOwnerAsync(ownerId, default)).ReturnsAsync(coop);
        _batches.Setup(b => b.GetByIdAsync(batch.Id, default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);

        await Assert.ThrowsAsync<DomainException>(() => CreateService().PublishBatchAsync(ownerId, batch.Id));
    }

    [Fact]
    public async Task TraceByBatchCode_UnsealedBatch_ThrowsDomainException()
    {
        var batch = HarvestBatch.Create(Guid.NewGuid(), "NHAP-01", "He2026", 10);
        _batches.Setup(b => b.GetByCodeWithLogsAsync("NHAP-01", default)).ReturnsAsync(batch);

        await Assert.ThrowsAsync<DomainException>(() => CreateService().TraceByBatchCodeAsync("NHAP-01"));
    }

    [Fact]
    public async Task TraceByBatchCode_RecalledBatch_ReturnsRecallWarningAndLogs()
    {
        var coop = Cooperative.Create(Guid.NewGuid(), "HTX Sóc Trăng", MekongProvince.SocTrang, "Trần Đề");
        var product = Product.Create(coop.Id, "Gạo ST25", 42_000m);
        var cert = Certification.Create(product.Id, CertificationType.OCOP, "OCOP-99", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(60)), "/cert.pdf");
        var batch = HarvestBatch.Create(product.Id, "ST25-01", "DongXuan", 100);
        batch.AddLog(LogActivityType.Planting, new DateOnly(2026, 1, 10), 0, "Gieo sạ");
        batch.SealAndHarvest(new DateOnly(2026, 4, 20));
        batch.Recall("Phát hiện dư lượng vượt ngưỡng");

        _batches.Setup(b => b.GetByCodeWithLogsAsync("ST25-01", default)).ReturnsAsync(batch);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);
        _coops.Setup(c => c.GetByIdAsync(coop.Id, default)).ReturnsAsync(coop);
        _products.Setup(p => p.GetLatestCertAsync(product.Id, default)).ReturnsAsync(cert);

        var res = await CreateService().TraceByBatchCodeAsync("ST25-01");

        Assert.True(res.IsRecalled);
        Assert.Equal("Phát hiện dư lượng vượt ngưỡng", res.RecallReason);
        Assert.True(res.IsCertificateValid);
        Assert.Single(res.CultivationLogs);
    }
}