using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ReportsController(IReportQueries reports, ICooperativeRepository coops) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("/api/staff/kpi")]
    [Authorize(Policy = AuthPolicies.StaffOnly)]
    public async Task<ActionResult<StaffKpiDto>> GetMyStaffKpi(CancellationToken ct)
        => Ok(await reports.GetStaffKpiAsync(CurrentUserId, ct));

    [HttpGet("admin")]
    [Authorize(Policy = AuthPolicies.AdminOnly)]
    public async Task<ActionResult<AdminRevenueReportDto>> GetAdminRevenue(
        [FromQuery] DateTime? fromUtc, [FromQuery] DateTime? toUtc, CancellationToken ct)
        => Ok(await reports.GetAdminRevenueAsync(fromUtc, toUtc, ct));

    [HttpGet("coop")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<ActionResult<CoopRevenueReportDto>> GetMyCoopRevenue(
        [FromQuery] DateTime? fromUtc, [FromQuery] DateTime? toUtc, CancellationToken ct)
    {
        var coop = await coops.GetByOwnerAsync(CurrentUserId, ct)
            ?? throw new DomainException("Không tìm thấy hồ sơ Hợp tác xã.");
        return Ok(await reports.GetCoopRevenueAsync(coop.Id, coop.Name, fromUtc, toUtc, ct));
    }
}