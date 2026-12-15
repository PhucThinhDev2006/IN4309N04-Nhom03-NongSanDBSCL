namespace NongSanDBSCL.Application.DTOs;

public sealed record StaffKpiDto(
    int ApprovedProducts,
    int RejectedProducts,
    int PendingProductsQueue,
    int ResolvedViolations,
    int DismissedViolations,
    int OpenViolationsQueue);

public sealed record CoopProductRevenueDto(
    Guid CooperativeId,
    string CooperativeName,
    Guid ProductId,
    string ProductName,
    int TotalQuantitySold,
    decimal GrossRevenue);

public sealed record AdminRevenueReportDto(
    int CompletedOrderCount,
    decimal TotalSubtotal,
    decimal TotalCommissionFee,
    decimal TotalShippingFee,
    decimal TotalCooperativeNetRevenue,
    IReadOnlyList<CoopProductRevenueDto> ByCooperativeAndProduct);

public sealed record CoopRevenueReportDto(
    Guid CooperativeId,
    string CooperativeName,
    int CompletedOrderCount,
    decimal GrossRevenue,
    decimal CommissionFee,
    decimal NetRevenue,
    IReadOnlyList<CoopProductRevenueDto> ByProduct);