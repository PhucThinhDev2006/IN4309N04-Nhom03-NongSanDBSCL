using NongSanDBSCL.Application.DTOs;

namespace NongSanDBSCL.Application.Interfaces;

public interface IStorefrontQueries
{
    Task<PagedResult<ProductCardDto>> SearchProductsAsync(ProductFilterQuery filter, CancellationToken ct = default);
    Task<ProductDetailDto?> GetProductDetailAsync(Guid productId, CancellationToken ct = default);
}