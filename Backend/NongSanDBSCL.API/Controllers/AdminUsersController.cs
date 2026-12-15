using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = AuthPolicies.AdminOnly)]
public sealed class AdminUsersController(AuthService auth) : ControllerBase
{
    private Guid AdminId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Độc quyền: chỉ Admin mới tạo được tài khoản Nhân viên
    [HttpPost("staff")]
    public async Task<IActionResult> CreateStaff(CreateStaffRequest req, CancellationToken ct)
        => Created("", new { staffId = await auth.CreateStaffAccountAsync(req, ct) });

    [HttpGet("users")]
    public async Task<ActionResult<IReadOnlyList<ProfileResponse>>> ListUsers(
        [FromQuery] UserRole? role, [FromQuery] AccountStatus? status, CancellationToken ct)
        => Ok(await auth.ListUsersAsync(role, status, ct));

    // Thu hồi (Suspended) hoặc cấp lại (Active) trạng thái hoạt động cho Nhân viên, HTX, Người dùng
    [HttpPut("users/{userId:guid}/status")]
    public async Task<IActionResult> SetStatus(Guid userId, SetAccountStatusRequest req, CancellationToken ct)
    {
        await auth.SetAccountStatusAsync(AdminId, userId, req, ct);
        return NoContent();
    }
}