using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ReportsController(IReportQueries reports) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("/api/staff/kpi")]
    [Authorize(Policy = AuthPolicies.StaffOnly)]
    public async Task<ActionResult<StaffKpiDto>> GetMyStaffKpi(CancellationToken ct)
        => Ok(await reports.GetStaffKpiAsync(CurrentUserId, ct));
}