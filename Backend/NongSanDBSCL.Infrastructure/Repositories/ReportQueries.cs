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

        public async Task<AdminRevenueReportDto> GetAdminRevenueAsync(DateTime? fromUtc, DateTime? toUtc, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                COUNT(*) AS CompletedOrderCount,
                ISNULL(SUM(Subtotal), 0) AS TotalSubtotal,
                ISNULL(SUM(CommissionFee), 0) AS TotalCommissionFee,
                ISNULL(SUM(ShippingFee), 0) AS TotalShippingFee,
                ISNULL(SUM(Subtotal - CommissionFee), 0) AS TotalCooperativeNetRevenue
            FROM dbo.Orders
            WHERE Status = @Completed
                AND (@FromUtc IS NULL OR CreatedAt >= @FromUtc)
                AND (@ToUtc IS NULL OR CreatedAt <= @ToUtc);

            SELECT
                c.Id AS CooperativeId,
                c.Name AS CooperativeName,
                p.Id AS ProductId,
                p.Name AS ProductName,
                ISNULL(SUM(oi.Quantity), 0) AS TotalQuantitySold,
                ISNULL(SUM(oi.UnitPrice * oi.Quantity), 0) AS GrossRevenue
            FROM dbo.Orders o
            INNER JOIN dbo.OrderItems oi ON oi.OrderId = o.Id
            INNER JOIN dbo.Products p ON p.Id = oi.ProductId
            INNER JOIN dbo.Cooperatives c ON c.Id = p.CooperativeId
            WHERE o.Status = @Completed
                AND (@FromUtc IS NULL OR o.CreatedAt >= @FromUtc)
                AND (@ToUtc IS NULL OR o.CreatedAt <= @ToUtc)
            GROUP BY c.Id, c.Name, p.Id, p.Name
            ORDER BY GrossRevenue DESC;
            """;

        await using var conn = CreateConnection();
        using var multi = await conn.QueryMultipleAsync(new CommandDefinition(sql, new
        {
            Completed = (int)OrderStatus.Completed,
            FromUtc = fromUtc,
            ToUtc = toUtc
        }, cancellationToken: ct));

        var summary = await multi.ReadSingleAsync<(int Count, decimal Sub, decimal Comm, decimal Ship, decimal Net)>();
        var breakdown = (await multi.ReadAsync<CoopProductRevenueDto>()).ToList();

        return new AdminRevenueReportDto(summary.Count, summary.Sub, summary.Comm, summary.Ship, summary.Net, breakdown);
    }

    public async Task<CoopRevenueReportDto> GetCoopRevenueAsync(
        Guid cooperativeId, string cooperativeName, DateTime? fromUtc, DateTime? toUtc, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                COUNT(DISTINCT o.Id) AS CompletedOrderCount,
                ISNULL(SUM(oi.UnitPrice * oi.Quantity), 0) AS GrossRevenue,
                ISNULL(SUM(ROUND(o.CommissionFee * (oi.UnitPrice * oi.Quantity) / NULLIF(o.Subtotal, 0), 0)), 0) AS CommissionFee
            FROM dbo.Orders o
            INNER JOIN dbo.OrderItems oi ON oi.OrderId = o.Id
            INNER JOIN dbo.Products p ON p.Id = oi.ProductId
            WHERE p.CooperativeId = @CoopId
                AND o.Status = @Completed
                AND (@FromUtc IS NULL OR o.CreatedAt >= @FromUtc)
                AND (@ToUtc IS NULL OR o.CreatedAt <= @ToUtc);

            SELECT
                c.Id AS CooperativeId,
                c.Name AS CooperativeName,
                p.Id AS ProductId,
                p.Name AS ProductName,
                ISNULL(SUM(oi.Quantity), 0) AS TotalQuantitySold,
                ISNULL(SUM(oi.UnitPrice * oi.Quantity), 0) AS GrossRevenue
            FROM dbo.Orders o
            INNER JOIN dbo.OrderItems oi ON oi.OrderId = o.Id
            INNER JOIN dbo.Products p ON p.Id = oi.ProductId
            INNER JOIN dbo.Cooperatives c ON c.Id = p.CooperativeId
            WHERE p.CooperativeId = @CoopId
                AND o.Status = @Completed
                AND (@FromUtc IS NULL OR o.CreatedAt >= @FromUtc)
                AND (@ToUtc IS NULL OR o.CreatedAt <= @ToUtc)
            GROUP BY c.Id, c.Name, p.Id, p.Name
            ORDER BY GrossRevenue DESC;
            """;

        await using var conn = CreateConnection();
        using var multi = await conn.QueryMultipleAsync(new CommandDefinition(sql, new
        {
            CoopId = cooperativeId,
            Completed = (int)OrderStatus.Completed,
            FromUtc = fromUtc,
            ToUtc = toUtc
        }, cancellationToken: ct));

        var s = await multi.ReadSingleAsync<(int Count, decimal Gross, decimal Comm)>();
        var byProduct = (await multi.ReadAsync<CoopProductRevenueDto>()).ToList();

        return new CoopRevenueReportDto(cooperativeId, cooperativeName, s.Count, s.Gross, s.Comm, s.Gross - s.Comm, byProduct);
    }
}