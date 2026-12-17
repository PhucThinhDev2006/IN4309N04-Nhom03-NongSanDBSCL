using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Application.DTOs;

public sealed record UpsertCooperativeRequest(string Name, MekongProvince Province, string Address);

public sealed record CreateProductWithCertRequest(
    string Name,
    decimal UnitPrice,
    string Unit,
    CertificationType CertType,
    string CertificateNumber,
    DateOnly ExpiresAt,
    string DocumentUrl);

public sealed record UpdateProductRequest(string Name, decimal UnitPrice, string Unit);

public sealed record RejectProductRequest(string Reason);

public sealed record PendingProductDto(
    Guid Id,
    Guid CooperativeId,
    string Name,
    decimal UnitPrice,
    string Unit,
    string? CertificateType,
    string? CertificateNumber,
    DateOnly? CertificateExpiresAt,
    string? DocumentUrl);