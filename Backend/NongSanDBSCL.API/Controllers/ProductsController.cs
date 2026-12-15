using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public sealed class ProductsController(IStorefrontQueries queries) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductCardDto>>> Search([FromQuery] ProductFilterQuery filter, CancellationToken ct)
        => Ok(await queries.SearchProductsAsync(filter, ct));

    [HttpGet("{productId:guid}")]
    public async Task<ActionResult<ProductDetailDto>> GetDetail(Guid productId, CancellationToken ct)
    {
        var detail = await queries.GetProductDetailAsync(productId, ct);
        return detail is null ? NotFound() : Ok(detail);
    }
}