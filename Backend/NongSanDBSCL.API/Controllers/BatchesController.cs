using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = AuthPolicies.CoopOnly)]
public sealed class BatchesController(TraceabilityService trace) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    public async Task<IActionResult> Create(CreateBatchRequest req, CancellationToken ct)
        => Created("", new { batchId = await trace.CreateBatchAsync(CurrentUserId, req, ct) });

    [HttpGet("me")]
    public async Task<ActionResult<IReadOnlyList<BatchSummaryResponse>>> GetMine(CancellationToken ct)
        => Ok(await trace.GetMyBatchesAsync(CurrentUserId, ct));

    [HttpDelete("{batchId:guid}")]
    public async Task<IActionResult> Delete(Guid batchId, CancellationToken ct)
    {
        await trace.DeleteBatchAsync(CurrentUserId, batchId, ct);
        return NoContent();
    }

    [HttpPost("{batchId:guid}/logs")]
    public async Task<ActionResult<AddLogResponse>> AddLog(Guid batchId, AddLogRequest req, CancellationToken ct)
        => Created("", await trace.AddLogAsync(CurrentUserId, batchId, req, ct));
    [HttpPost("{batchId:guid}/harvest")]
    public async Task<ActionResult<HarvestResponse>> Harvest(Guid batchId, HarvestRequest req, CancellationToken ct)
        => Ok(await trace.SealAndHarvestAsync(CurrentUserId, batchId, req, ct));

    [HttpPost("{batchId:guid}/publish")]
    public async Task<IActionResult> Publish(Guid batchId, CancellationToken ct)
    {
        await trace.PublishBatchAsync(CurrentUserId, batchId, ct);
        return NoContent();
    }

    [HttpGet("/api/trace/{batchCode}")]
    [AllowAnonymous] // Ghi đè [Authorize] ở cấp class để Khách vãng lai quét QR không cần đăng nhập
    public async Task<ActionResult<PublicTraceResponse>> TracePublic(string batchCode, CancellationToken ct)
        => Ok(await trace.TraceByBatchCodeAsync(batchCode, ct));
}