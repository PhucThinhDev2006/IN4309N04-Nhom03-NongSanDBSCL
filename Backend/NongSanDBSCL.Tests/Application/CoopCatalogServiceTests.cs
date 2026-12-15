using Moq;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.Tests.Application;

public sealed class CoopCatalogServiceTests
{
    private readonly Mock<ICooperativeRepository> _coops = new();
    private readonly Mock<IProductModerationRepository> _products = new();
    private readonly Mock<IRepository<Certification>> _certs = new();
    private readonly Mock<IUnitOfWork> _uow = new();

    private CoopCatalogService CreateService() => new(_coops.Object, _products.Object, _certs.Object, _uow.Object);

    [Fact]
    public async Task CreateProductWithCert_ExpiredCert_ThrowsDomainException()
    {
        var ownerId = Guid.NewGuid();
        var coop = Cooperative.Create(ownerId, "HTX Xoài", MekongProvince.DongThap, "Cao Lãnh");
        _coops.Setup(c => c.GetByOwnerAsync(ownerId, default)).ReturnsAsync(coop);

        var expired = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));
        var req = new CreateProductWithCertRequest("Xoài Cát", 60_000m, "kg", CertificationType.VietGAP, "VG-01", expired, "/cert.pdf");

        await Assert.ThrowsAsync<DomainException>(() => CreateService().CreateProductWithCertAsync(ownerId, req));
    }

    [Fact]
    public async Task UpdateMyProduct_BelongsToAnotherCoop_ThrowsUnauthorizedAccess()
    {
        // Arrange: HTX A sở hữu product, nhưng HTX B cố sửa (IDOR)
        var coopA = Cooperative.Create(Guid.NewGuid(), "HTX A", MekongProvince.DongThap, "Đồng Tháp");
        var ownerB = Guid.NewGuid();
        var coopB = Cooperative.Create(ownerB, "HTX B", MekongProvince.CanTho, "Cần Thơ");
        var productOfA = Product.Create(coopA.Id, "Xoài A", 50_000m);

        _coops.Setup(c => c.GetByOwnerAsync(ownerB, default)).ReturnsAsync(coopB);
        _products.Setup(p => p.GetByIdAsync(productOfA.Id, default)).ReturnsAsync(productOfA);

        // Act & Assert: phải ném UnauthorizedAccessException (-> 403 Forbidden)
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            CreateService().UpdateMyProductAsync(ownerB, productOfA.Id, new UpdateProductRequest("Bị sửa", 10_000m, "kg")));
    }

    [Fact]
    public async Task UpdateMyProduct_OwnProduct_ResetsApprovalToPending()
    {
        var ownerId = Guid.NewGuid();
        var coop = Cooperative.Create(ownerId, "HTX A", MekongProvince.DongThap, "Đồng Tháp");
        var product = Product.Create(coop.Id, "Xoài cũ", 50_000m);
        product.Approve(Guid.NewGuid()); // Đã từng được duyệt

        _coops.Setup(c => c.GetByOwnerAsync(ownerId, default)).ReturnsAsync(coop);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);

        await CreateService().UpdateMyProductAsync(ownerId, product.Id, new UpdateProductRequest("Xoài mới", 70_000m, "kg"));

        Assert.Equal("Xoài mới", product.Name);
        Assert.Equal(ApprovalStatus.Pending, product.ApprovalStatus); // Tự quay về chờ duyệt lại
    }

    [Fact]
    public async Task ApproveProduct_WithValidCert_SetsApprovedAndStaffId()
    {
        var staffId = Guid.NewGuid();
        var product = Product.Create(Guid.NewGuid(), "Gạo ST25", 42_000m);
        var cert = Certification.Create(product.Id, CertificationType.OCOP, "OCOP-01", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)), "/cert.pdf");

        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);
        _products.Setup(p => p.GetLatestCertAsync(product.Id, default)).ReturnsAsync(cert);

        await CreateService().ApproveProductAsync(staffId, product.Id);

        Assert.Equal(ApprovalStatus.Approved, product.ApprovalStatus);
        Assert.Equal(staffId, product.ApprovedByStaffId);
    }

    [Fact]
    public async Task ApproveProduct_WithExpiredCert_ThrowsDomainException()
    {
        var product = Product.Create(Guid.NewGuid(), "Gạo ST25", 42_000m);
        var expiredCert = Certification.Create(product.Id, CertificationType.OCOP, "OCOP-01", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)), "/cert.pdf");

        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);
        _products.Setup(p => p.GetLatestCertAsync(product.Id, default)).ReturnsAsync(expiredCert);

        await Assert.ThrowsAsync<DomainException>(() => CreateService().ApproveProductAsync(Guid.NewGuid(), product.Id));
    }

    [Fact]
    public async Task RejectProduct_WithReason_SetsRejectedAndSavesReason()
    {
        var staffId = Guid.NewGuid();
        var product = Product.Create(Guid.NewGuid(), "Cam Sành", 30_000m);
        _products.Setup(p => p.GetByIdAsync(product.Id, default)).ReturnsAsync(product);

        await CreateService().RejectProductAsync(staffId, product.Id, new RejectProductRequest("Ảnh chứng nhận bị mờ"));

        Assert.Equal(ApprovalStatus.Rejected, product.ApprovalStatus);
        Assert.Equal(staffId, product.ApprovedByStaffId);
        Assert.Equal("Ảnh chứng nhận bị mờ", product.RejectReason);
    }
}