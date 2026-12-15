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

public sealed record HarvestRequest(DateOnly HarvestDate);
public sealed record HarvestResponse(Guid BatchId, string BatchCode, string QrCode, string TraceUrl, DateOnly HarvestedAt);