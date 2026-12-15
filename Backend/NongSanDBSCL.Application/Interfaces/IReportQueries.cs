using NongSanDBSCL.Application.DTOs;

namespace NongSanDBSCL.Application.Interfaces;

public interface IReportQueries
{
    Task<StaffKpiDto> GetStaffKpiAsync(Guid staffId, CancellationToken ct = default);
}