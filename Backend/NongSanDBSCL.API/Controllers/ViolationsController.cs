using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ViolationsController(OperationsService ops) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    [Authorize(Policy = AuthPolicies.CustomerOnly)]
    public async Task<IActionResult> Create(CreateViolationRequest req, CancellationToken ct)
        => Created("", new { reportId = await ops.ReportViolationAsync(CurrentUserId, req, ct) });

    [HttpGet("open")]
    [Authorize(Policy = AuthPolicies.StaffOnly)]
    public async Task<IActionResult> GetOpen(CancellationToken ct)
        => Ok(await ops.GetOpenViolationsAsync(ct));

    [HttpPost("{reportId:guid}/resolve")]
    [Authorize(Policy = AuthPolicies.StaffOnly)]
    public async Task<IActionResult> Resolve(Guid reportId, ResolveViolationRequest req, CancellationToken ct)
    {
        await ops.ResolveViolationAsync(CurrentUserId, reportId, req, ct);
        return NoContent();
    }

    [HttpPost("/api/batches/{batchId:guid}/recall")]
    [Authorize(Policy = AuthPolicies.StaffOnly)]
    public async Task<IActionResult> RecallBatch(Guid batchId, RecallBatchRequest req, CancellationToken ct)
    {
        await ops.RecallBatchAsync(batchId, req, ct);
        return NoContent();
    }
}