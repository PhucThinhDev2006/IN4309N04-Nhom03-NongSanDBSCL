using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.Application.Services;

public sealed class CoopCatalogService(
    ICooperativeRepository coops,
    IProductModerationRepository products,
    IRepository<Certification> certs,
    IUnitOfWork uow)
{
    public async Task<Guid> UpsertMyCoopAsync(Guid ownerUserId, UpsertCooperativeRequest req, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct);
        if (coop is null)
        {
            coop = Cooperative.Create(ownerUserId, req.Name, req.Province, req.Address);
            await coops.AddAsync(coop, ct);
        }
        else
        {
            coop.UpdateInfo(req.Name, req.Province, req.Address);
        }

        await uow.SaveChangesAsync(ct);
        return coop.Id;
    }

    public async Task<Guid> CreateProductWithCertAsync(Guid ownerUserId, CreateProductWithCertRequest req, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct) ?? throw new DomainException("Vui lòng cập nhật hồ sơ Hợp tác xã trước khi thêm sản phẩm.");

        if (req.ExpiresAt < DateOnly.FromDateTime(DateTime.UtcNow))
        {
            throw new DomainException("Giấy chứng nhận đã hết hạn, không thể nộp duyệt.");
        }

        var product = Product.Create(coop.Id, req.Name, req.UnitPrice, req.Unit);
        var cert = Certification.Create(product.Id, req.CertType, req.CertificateNumber, req.ExpiresAt, req.DocumentUrl);

        await products.AddAsync(product, ct);
        await certs.AddAsync(cert, ct);
        await uow.SaveChangesAsync(ct);
        return product.Id;
    }

    public async Task UpdateMyProductAsync(Guid ownerUserId, Guid productId, UpdateProductRequest req, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct) ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");

        var product = await products.GetByIdAsync(productId, ct) ?? throw new DomainException("Không tìm thấy sản phẩm.");

        // Chống IDOR: HTX không được phép sửa sản phẩm thuộc HTX khác -> GlobalExceptionHandler trả 403
        if (product.CooperativeId != coop.Id)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền sửa sản phẩm của Hợp tác xã khác.");
        }

        product.UpdateInfo(req.Name, req.UnitPrice, req.Unit);
        await uow.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<PendingProductDto>> GetPendingProductsAsync(CancellationToken ct = default)
    {
        var pending = await products.GetPendingAsync(ct);
        var result = new List<PendingProductDto>(pending.Count);
        foreach (var p in pending)
        {
            var cert = await products.GetLatestCertAsync(p.Id, ct);
            result.Add(new PendingProductDto(
                p.Id,
                p.CooperativeId,
                p.Name,
                p.UnitPrice,
                p.Unit,
                cert?.Type.ToString(),
                cert?.CertificateNumber,
                cert?.ExpiresAt,
                cert?.DocumentUrl));
        }
        return result;
    }

    public async Task ApproveProductAsync(Guid staffId, Guid productId, CancellationToken ct = default)
    {
        var product = await products.GetByIdAsync(productId, ct)
            ?? throw new DomainException("Không tìm thấy sản phẩm.");

        var cert = await products.GetLatestCertAsync(productId, ct);
        if (cert is null || !cert.IsValidOn(DateOnly.FromDateTime(DateTime.UtcNow)))
        {
            throw new DomainException("Sản phẩm không có chứng nhận hợp lệ hoặc chứng nhận đã hết hạn.");
        }

        product.Approve(staffId);
        await uow.SaveChangesAsync(ct);
    }

    public async Task RejectProductAsync(Guid staffId, Guid productId, RejectProductRequest req, CancellationToken ct = default)
    {
        var product = await products.GetByIdAsync(productId, ct)
            ?? throw new DomainException("Không tìm thấy sản phẩm.");

        product.Reject(staffId, req.Reason);
        await uow.SaveChangesAsync(ct);
    }
}