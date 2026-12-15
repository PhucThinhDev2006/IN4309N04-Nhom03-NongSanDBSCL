namespace NongSanDBSCL.Application.DTOs;

public sealed record StaffKpiDto(
    int ApprovedProducts,
    int RejectedProducts,
    int PendingProductsQueue,
    int ResolvedViolations,
    int DismissedViolations,
    int OpenViolationsQueue);