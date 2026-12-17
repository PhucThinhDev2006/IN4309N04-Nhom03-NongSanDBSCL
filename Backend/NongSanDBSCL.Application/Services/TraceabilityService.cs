using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Application.Services;

public sealed class TraceabilityService(
    ICooperativeRepository coops,
    IProductModerationRepository products,
    IHarvestBatchRepository batches,
    IRepository<CultivationLog> logs,
    IUnitOfWork uow)
{
    public async Task<Guid> CreateBatchAsync(Guid ownerUserId, CreateBatchRequest req, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct)
            ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");

        var product = await products.GetByIdAsync(req.ProductId, ct)
            ?? throw new DomainException("Không tìm thấy sản phẩm.");

        if (product.CooperativeId != coop.Id)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền tạo lô cho sản phẩm của Hợp tác xã khác.");
        }

        var batch = HarvestBatch.Create(product.Id, req.BatchCode, req.Season, req.InitialQuantity);
        await batches.AddAsync(batch, ct);
        await uow.SaveChangesAsync(ct);
        return batch.Id;
    }

    public async Task<IReadOnlyList<BatchSummaryResponse>> GetMyBatchesAsync(Guid ownerUserId, CancellationToken ct = default)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct)
            ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");

        var list = await batches.GetByCooperativeAsync(coop.Id, ct);
        return list.Select(b => new BatchSummaryResponse(
            b.Id, b.ProductId, b.BatchCode, b.Season, b.AvailableQuantity,
            b.Status.ToString(), b.HarvestedAt, b.GetSafeHarvestDate(), b.QrCode)).ToList();
    }

    public async Task DeleteBatchAsync(Guid ownerUserId, Guid batchId, CancellationToken ct = default)
    {
        var (batch, _) = await GetOwnedBatchAsync(ownerUserId, batchId, includeLogs: false, ct);
        var hasOrders = await batches.HasOrdersAsync(batchId, ct);
        batch.EnsureCanDelete(hasOrders); // Luật cứng: chỉ xóa khi Draft và chưa có đơn hàng
        batches.Remove(batch);
        await uow.SaveChangesAsync(ct);
    }

    // Helper dùng chung cho 6.1, 6.2, 6.3: tập trung kiểm tra quyền sở hữu HTX (chống IDOR) ở 1 chỗ duy nhất
    private async Task<(HarvestBatch Batch, Product Product)> GetOwnedBatchAsync(
        Guid ownerUserId, Guid batchId, bool includeLogs, CancellationToken ct)
    {
        var coop = await coops.GetByOwnerAsync(ownerUserId, ct)
            ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");

        var batch = includeLogs
            ? await batches.GetWithLogsAsync(batchId, ct)
            : await batches.GetByIdAsync(batchId, ct);
        if (batch is null)
        {
            throw new DomainException("Không tìm thấy lô mùa vụ.");
        }

        var product = await products.GetByIdAsync(batch.ProductId, ct)
            ?? throw new DomainException("Không tìm thấy sản phẩm của lô.");

        if (product.CooperativeId != coop.Id)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền thao tác trên lô hàng của Hợp tác xã khác.");
        }

        return (batch, product);
    }

    public async Task<AddLogResponse> AddLogAsync(Guid ownerUserId, Guid batchId, AddLogRequest req, CancellationToken ct = default)
    {
        // includeLogs: true để GetSafeHarvestDate() tính MAX trên toàn bộ nhật ký cũ + mới
        var (batch, _) = await GetOwnedBatchAsync(ownerUserId, batchId, includeLogs: true, ct);
        var log = batch.AddLog(req.ActivityType, req.AppliedAt, req.QuarantineDays, req.Note);
        await logs.AddAsync(log, ct); // Báo rõ EF Core đây là INSERT (tránh bẫy Guid tự sinh bị hiểu nhầm là UPDATE)
        await uow.SaveChangesAsync(ct);
        return new AddLogResponse(log.Id, batch.GetSafeHarvestDate(), batch.Status.ToString());
    }
    public async Task<HarvestResponse> SealAndHarvestAsync(Guid ownerUserId, Guid batchId, HarvestRequest req, CancellationToken ct = default)
    {
        // includeLogs: true bắt buộc để kiểm tra đủ toàn bộ nhật ký phun thuốc (PHI)
        var (batch, _) = await GetOwnedBatchAsync(ownerUserId, batchId, includeLogs: true, ct);
        batch.SealAndHarvest(req.HarvestDate, req.HarvestImages);
        await uow.SaveChangesAsync(ct);

        return new HarvestResponse(batch.Id, batch.BatchCode, batch.QrCode!, $"/api/trace/{batch.BatchCode}", batch.HarvestedAt!.Value);
    }

    public async Task PublishBatchAsync(Guid ownerUserId, Guid batchId, CancellationToken ct = default)
    {
        var (batch, product) = await GetOwnedBatchAsync(ownerUserId, batchId, includeLogs: false, ct);

        if (product.ApprovalStatus != ApprovalStatus.Approved)
        {
            throw new DomainException("Sản phẩm chưa được Nhân viên kiểm duyệt, không thể mở bán.");
        }

        var cert = await products.GetLatestCertAsync(product.Id, ct);
        if (cert is null || !cert.IsValidOn(DateOnly.FromDateTime(DateTime.UtcNow)))
        {
            throw new DomainException("Chứng nhận sản phẩm không hợp lệ hoặc đã hết hạn, không thể mở bán.");
        }

        batch.PublishForSale();
        await uow.SaveChangesAsync(ct);
    }

    public async Task<PublicTraceResponse> TraceByBatchCodeAsync(string batchCode, CancellationToken ct = default)
    {
        var batch = await batches.GetByCodeWithLogsAsync(batchCode, ct)
            ?? throw new DomainException($"Không tìm thấy lô hàng với mã '{batchCode}'.");

        if (batch.Status < BatchStatus.Sealed)
        {
            throw new DomainException("Lô hàng chưa chốt thu hoạch, chưa phát hành tem truy xuất.");
        }

        var product = await products.GetByIdAsync(batch.ProductId, ct)
            ?? throw new DomainException("Không tìm thấy sản phẩm của lô.");
        var coop = await coops.GetByIdAsync(product.CooperativeId, ct)
            ?? throw new DomainException("Không tìm thấy Hợp tác xã.");
        var cert = await products.GetLatestCertAsync(product.Id, ct);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var timeline = batch.Logs
            .OrderBy(l => l.AppliedAt).ThenBy(l => l.RecordedAt)
            .Select(l => new CultivationLogItemDto(l.ActivityType.ToString(), l.AppliedAt, l.QuarantineDays, l.Note, l.RecordedAt))
            .ToList();

        return new PublicTraceResponse(
            batch.BatchCode,
            batch.Season,
            batch.Status.ToString(),
            IsRecalled: batch.Status == BatchStatus.Recalled,
            batch.RecallReason,
            batch.HarvestedAt,
            batch.QrCode,
            product.Name,
            coop.Name,
            coop.Province.ToString(),
            coop.Address,
            cert?.Type.ToString(),
            cert?.CertificateNumber,
            cert?.ExpiresAt,
            IsCertificateValid: cert is not null && cert.IsValidOn(today),
            timeline,
            batch.GetHarvestImages());
    }
}