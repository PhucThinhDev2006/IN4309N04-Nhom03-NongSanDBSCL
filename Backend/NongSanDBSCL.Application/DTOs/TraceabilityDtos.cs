namespace NongSanDBSCL.Application.DTOs;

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