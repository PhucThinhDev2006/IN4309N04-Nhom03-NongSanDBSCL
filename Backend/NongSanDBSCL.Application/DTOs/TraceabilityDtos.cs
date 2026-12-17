namespace NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Domain.Enums;

public sealed record CreateBatchRequest(Guid ProductId, string BatchCode, string Season, int InitialQuantity);

public sealed record BatchSummaryResponse(
    Guid Id,
    Guid ProductId,
    string BatchCode,
    string Season,
    int AvailableQuantity,
    string Status,
    DateOnly? HarvestedAt,
    DateOnly? SafeHarvestDate,
    string? QrCode);

public sealed record AddLogRequest(LogActivityType ActivityType, DateOnly AppliedAt, int QuarantineDays, string Note);
public sealed record AddLogResponse(Guid LogId, DateOnly? SafeHarvestDate, string BatchStatus);

public sealed record HarvestRequest(DateOnly HarvestDate, IReadOnlyList<string>? HarvestImages = null);
public sealed record HarvestResponse(Guid BatchId, string BatchCode, string QrCode, string TraceUrl, DateOnly HarvestedAt);

public sealed record CultivationLogItemDto(
    string ActivityType,
    DateOnly AppliedAt,
    int QuarantineDays,
    string Note,
    DateTime RecordedAt);

public sealed record PublicTraceResponse(
    string BatchCode,
    string Season,
    string Status,
    bool IsRecalled,
    string? RecallReason,
    DateOnly? HarvestedAt,
    string? QrCode,
    string ProductName,
    string CooperativeName,
    string Province,
    string CooperativeAddress,
    string? CertificateType,
    string? CertificateNumber,
    DateOnly? CertificateExpiresAt,
    bool IsCertificateValid,
    IReadOnlyList<CultivationLogItemDto> CultivationLogs,
    IReadOnlyList<string> HarvestImages);