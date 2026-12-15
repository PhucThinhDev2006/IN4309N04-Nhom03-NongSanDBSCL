using NongSanDBSCL.Application.DTOs;

namespace NongSanDBSCL.Application.Interfaces;

public interface IReportQueries
{
    Task<StaffKpiDto> GetStaffKpiAsync(Guid staffId, CancellationToken ct = default);
    Task<AdminRevenueReportDto> GetAdminRevenueAsync(DateTime? fromUtc, DateTime? toUtc, CancellationToken ct = default);
    Task<CoopRevenueReportDto> GetCoopRevenueAsync(Guid cooperativeId, string cooperativeName, DateTime? fromUtc, DateTime? toUtc, CancellationToken ct = default);
}