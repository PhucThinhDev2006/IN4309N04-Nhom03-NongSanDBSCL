using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.Application.Services;

public sealed class OperationsService(
    IViolationReportRepository reports,
    ICooperativeRepository coops,
    IHarvestBatchRepository batches,
    IUnitOfWork uow)
{
    public async Task<Guid> ReportViolationAsync(Guid reporterId, CreateViolationRequest req, CancellationToken ct = default)
    {
        if (await coops.GetByIdAsync(req.CooperativeId, ct) is null)
        {
            throw new DomainException("Không tìm thấy Hợp tác xã bị báo cáo.");
        }

        if (req.BatchId.HasValue && await batches.GetByIdAsync(req.BatchId.Value, ct) is null)
        {
            throw new DomainException("Không tìm thấy lô hàng bị báo cáo.");
        }

        var report = ViolationReport.Create(reporterId, req.CooperativeId, req.BatchId, req.Reason);
        await reports.AddAsync(report, ct);
        await uow.SaveChangesAsync(ct);
        return report.Id;
    }

    public Task<IReadOnlyList<ViolationReport>> GetOpenViolationsAsync(CancellationToken ct = default) =>
        reports.GetOpenAsync(ct);

    public async Task ResolveViolationAsync(Guid staffId, Guid reportId, ResolveViolationRequest req, CancellationToken ct = default)
    {
        var report = await reports.GetByIdAsync(reportId, ct)
            ?? throw new DomainException("Không tìm thấy báo cáo vi phạm.");

        report.Resolve(staffId, req.ResolutionNote, req.Dismissed);

        // Nếu xác nhận vi phạm + yêu cầu thu hồi lô -> thu hồi ngay trong cùng 1 lần SaveChanges
        if (!req.Dismissed && req.RecallBatch && report.BatchId.HasValue)
        {
            var batch = await batches.GetByIdAsync(report.BatchId.Value, ct);
            batch?.Recall(req.ResolutionNote);
        }

        await uow.SaveChangesAsync(ct);
    }

    public async Task RecallBatchAsync(Guid batchId, RecallBatchRequest req, CancellationToken ct = default)
    {
        var batch = await batches.GetByIdAsync(batchId, ct)
            ?? throw new DomainException("Không tìm thấy lô hàng.");

        batch.Recall(req.Reason); // Lập tức ngừng bán & bật cờ cảnh báo IsRecalled trên trang tra cứu QR
        await uow.SaveChangesAsync(ct);
    }
}