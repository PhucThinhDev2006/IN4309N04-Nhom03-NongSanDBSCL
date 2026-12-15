using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Infrastructure.Repositories;

public sealed class ReportQueries(IConfiguration config) : IReportQueries
{
    private SqlConnection CreateConnection() =>
        new(config.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Thiếu chuỗi kết nối DefaultConnection."));

    public async Task<StaffKpiDto> GetStaffKpiAsync(Guid staffId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                (SELECT COUNT(*) FROM dbo.Products WHERE ApprovedByStaffId = @StaffId AND ApprovalStatus = @Approved) AS ApprovedProducts,
                (SELECT COUNT(*) FROM dbo.Products WHERE ApprovedByStaffId = @StaffId AND ApprovalStatus = @Rejected) AS RejectedProducts,
                (SELECT COUNT(*) FROM dbo.Products WHERE ApprovalStatus = @Pending) AS PendingProductsQueue,
                (SELECT COUNT(*) FROM dbo.ViolationReports WHERE HandledByStaffId = @StaffId AND Status = @Resolved) AS ResolvedViolations,
                (SELECT COUNT(*) FROM dbo.ViolationReports WHERE HandledByStaffId = @StaffId AND Status = @Dismissed) AS DismissedViolations,
                (SELECT COUNT(*) FROM dbo.ViolationReports WHERE Status = @Open) AS OpenViolationsQueue;
            """;

        await using var conn = CreateConnection();
        return await conn.QuerySingleAsync<StaffKpiDto>(new CommandDefinition(sql, new
        {
            StaffId = staffId,
            Approved = (int)ApprovalStatus.Approved,
            Rejected = (int)ApprovalStatus.Rejected,
            Pending = (int)ApprovalStatus.Pending,
            Resolved = (int)ViolationReportStatus.Resolved,
            Dismissed = (int)ViolationReportStatus.Dismissed,
            Open = (int)ViolationReportStatus.Open
        }, cancellationToken: ct));
    }
}