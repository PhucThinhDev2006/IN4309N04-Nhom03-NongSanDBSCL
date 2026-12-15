using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/moderation/products")]
[Authorize(Policy = AuthPolicies.StaffOnly)]
public sealed class ModerationController(CoopCatalogService catalog) : ControllerBase
{
    private Guid StaffId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("pending")]
    public async Task<IActionResult> GetPending(CancellationToken ct)
        => Ok(await catalog.GetPendingProductsAsync(ct));

    [HttpPost("{productId:guid}/approve")]
    public async Task<IActionResult> Approve(Guid productId, CancellationToken ct)
    {
        await catalog.ApproveProductAsync(StaffId, productId, ct);
        return NoContent();
    }

    [HttpPost("{productId:guid}/reject")]
    public async Task<IActionResult> Reject(Guid productId, RejectProductRequest req, CancellationToken ct)
    {
        await catalog.RejectProductAsync(StaffId, productId, req, ct);
        return NoContent();
    }
}