using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Interfaces;
using System.Security.Claims;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class CooperativesController(ICooperativeRepository coops, CoopCatalogService catalog) : ControllerBase
{
    [HttpGet("/api/provinces")]
    [AllowAnonymous]
    public IActionResult GetProvinces()
    {
        var list = Enum.GetValues<MekongProvince>()
            .Select(p => new { id = (int)p, code = p.ToString() });
        return Ok(list);
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] MekongProvince? province, CancellationToken ct)
    {
        var list = await coops.GetByProvinceAsync(province, ct);
        return Ok(list.Select(c => new
        {
            c.Id,
            c.Name,
            provinceId = (int)c.Province,
            province = c.Province.ToString(),
            c.Address
        }));
    }

    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPut("me")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<IActionResult> UpsertMyCoop(UpsertCooperativeRequest req, CancellationToken ct)
        => Ok(new { cooperativeId = await catalog.UpsertMyCoopAsync(CurrentUserId, req, ct) });

    [HttpPost("me/products")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<IActionResult> CreateProduct(CreateProductWithCertRequest req, CancellationToken ct)
        => Created("", new { productId = await catalog.CreateProductWithCertAsync(CurrentUserId, req, ct) });

    [HttpPut("me/products/{productId:guid}")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<IActionResult> UpdateProduct(Guid productId, UpdateProductRequest req, CancellationToken ct)
    {
        await catalog.UpdateMyProductAsync(CurrentUserId, productId, req, ct);
        return NoContent();
    }
}