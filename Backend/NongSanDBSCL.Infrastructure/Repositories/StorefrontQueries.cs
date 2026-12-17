using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Infrastructure.Data;

namespace NongSanDBSCL.Infrastructure.Repositories;

public sealed class StorefrontQueries(AppDbContext db) : IStorefrontQueries
{
    public async Task<PagedResult<ProductCardDto>> SearchProductsAsync(ProductFilterQuery f, CancellationToken ct = default)
    {
        var page = Math.Max(1, f.Page);
        var pageSize = Math.Clamp(f.PageSize, 1, 50); // Chống DoS bằng pageSize=999999
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // Chỉ hiển thị SP đã được Nhân viên duyệt + có chứng nhận còn hạn + có lô đang mở bán
        var query =
            from p in db.Products.AsNoTracking()
            join c in db.Cooperatives.AsNoTracking() on p.CooperativeId equals c.Id
            join cert in db.Certifications.AsNoTracking() on p.Id equals cert.ProductId
            where p.ApprovalStatus == ApprovalStatus.Approved && cert.ExpiresAt >= today
            select new { p, c, cert };

        if (f.Province.HasValue)
        {
            query = query.Where(x => x.c.Province == f.Province.Value);
        }
        if (f.CertType.HasValue)
        {
            query = query.Where(x => x.cert.Type == f.CertType.Value);
        }
        if (f.MinPrice.HasValue)
        {
            query = query.Where(x => x.p.UnitPrice >= f.MinPrice.Value);
        }
        if (f.MaxPrice.HasValue)
        {
            query = query.Where(x => x.p.UnitPrice <= f.MaxPrice.Value);
        }
        if (!string.IsNullOrWhiteSpace(f.Search))
        {
            var kw = f.Search.Trim();
            // Chỉ lọc theo tên HTX khi người dùng chủ động gõ "HTX", tránh gõ "Xoài" ra hết sản phẩm của "HTX Xoài Cao Lãnh"
            query = kw.StartsWith("HTX", StringComparison.OrdinalIgnoreCase)
                ? query.Where(x => x.c.Name.Contains(kw))
                : query.Where(x => x.p.Name.Contains(kw));
        }

        var total = await query.CountAsync(ct);

        var items = await query
            .OrderBy(x => x.p.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new ProductCardDto(
                x.p.Id,
                x.p.Name,
                x.p.UnitPrice,
                x.p.Unit,
                x.c.Name,
                x.c.Province.ToString(),
                x.cert.Type.ToString(),
                db.HarvestBatches
                    .Where(b => b.ProductId == x.p.Id && b.Status == BatchStatus.OnSale)
                    .Sum(b => (int?)b.AvailableQuantity) ?? 0))
            .ToListAsync(ct);

        return new PagedResult<ProductCardDto>(items, total, page, pageSize);
    }

    public async Task<ProductDetailDto?> GetProductDetailAsync(Guid productId, CancellationToken ct = default)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var info = await (
            from p in db.Products.AsNoTracking()
            join c in db.Cooperatives.AsNoTracking() on p.CooperativeId equals c.Id
            join cert in db.Certifications.AsNoTracking() on p.Id equals cert.ProductId
            where p.Id == productId && p.ApprovalStatus == ApprovalStatus.Approved && cert.ExpiresAt >= today
            orderby cert.ExpiresAt descending
            select new { p, c, cert }
        ).FirstOrDefaultAsync(ct);

        if (info is null) 
        {
            return null;
        }

        var rawBatches = await db.HarvestBatches.AsNoTracking()
            .Where(b => b.ProductId == productId && b.Status == BatchStatus.OnSale && b.AvailableQuantity > 0)
            .OrderBy(b => b.HarvestedAt)
            .Select(b => new { b.Id, b.BatchCode, b.Season, b.AvailableQuantity, b.HarvestedAt, b.QrCode, b.HarvestImagesJson })
            .ToListAsync(ct);

        var batches = rawBatches
            .Select(b => new SaleBatchDto(
                b.Id, b.BatchCode, b.Season, b.AvailableQuantity, b.HarvestedAt, b.QrCode,
                HarvestBatch.ParseImages(b.HarvestImagesJson)))
            .ToList();

        return new ProductDetailDto(
            info.p.Id, info.p.Name, info.p.UnitPrice, info.p.Unit,
            info.c.Name, info.c.Province.ToString(), info.c.Address,
            info.cert.Type.ToString(), info.cert.CertificateNumber, info.cert.ExpiresAt,
            batches);
    }
}