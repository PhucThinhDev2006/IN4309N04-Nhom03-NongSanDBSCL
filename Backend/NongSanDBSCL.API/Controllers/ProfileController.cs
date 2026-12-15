using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Mọi vai trò đã đăng nhập (User, HTX, Nhân viên, Admin) đều tự sửa được hồ sơ mình
public sealed class ProfileController(AuthService auth) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<ProfileResponse>> Get(CancellationToken ct)
        => Ok(await auth.GetProfileAsync(CurrentUserId, ct));

    [HttpPut]
    public async Task<IActionResult> Update(UpdateProfileRequest req, CancellationToken ct)
    {
        await auth.UpdateProfileAsync(CurrentUserId, req, ct);
        return NoContent();
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest req, CancellationToken ct)
    {
        await auth.ChangePasswordAsync(CurrentUserId, req, ct);
        return Ok(new { message = "Đổi mật khẩu thành công." });
    }
}