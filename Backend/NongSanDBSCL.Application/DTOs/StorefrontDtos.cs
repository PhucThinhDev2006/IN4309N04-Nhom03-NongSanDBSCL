using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Application.DTOs;

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize);

public sealed record ProductFilterQuery(
    MekongProvince? Province = null,
    CertificationType? CertType = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 12);

public sealed record ProductCardDto(
    Guid ProductId,
    string Name,
    decimal UnitPrice,
    string Unit,
    string CooperativeName,
    string Province,
    string CertificationType,
    int TotalAvailableStock);

public sealed record SaleBatchDto(
    Guid BatchId,
    string BatchCode,
    string Season,
    int AvailableQuantity,
    DateOnly? HarvestedAt,
    string? QrCode,
    IReadOnlyList<string> HarvestImages);

public sealed record ProductDetailDto(
    Guid ProductId,
    string Name,
    decimal UnitPrice,
    string Unit,
    string CooperativeName,
    string Province,
    string CooperativeAddress,
    string CertificationType,
    string CertificateNumber,
    DateOnly CertificateExpiresAt,
    IReadOnlyList<SaleBatchDto> AvailableBatches);