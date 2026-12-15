using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.Application.Services;

public sealed class AuthService(
    IUserRepository users,
    IUnitOfWork uow,
    IPasswordHasher hasher,
    IJwtTokenService jwt)
{
    public async Task<Guid> RegisterAsync(RegisterRequest req, CancellationToken ct = default)
    {
        // Luật cứng: chỉ Người dùng và HTX được tự đăng ký; Nhân viên chỉ Admin được tạo
        if (req.Role is not (UserRole.Customer or UserRole.Cooperative))
        {
            throw new DomainException("Chỉ được phép đăng ký vai trò Người dùng hoặc Hợp tác xã.");
        }

        if (req.Password.Length < 6)
        {
            throw new DomainException("Mật khẩu phải có ít nhất 6 ký tự.");

        }
        if (await users.GetByEmailAsync(req.Email, ct) is not null)
        {
            throw new DomainException("Email này đã được đăng ký.");
        }

        var user = User.Create(req.Email, hasher.Hash(req.Password), req.FullName, req.Phone, req.Role);
        await users.AddAsync(user, ct);
        await uow.SaveChangesAsync(ct);
        return user.Id;
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest req, CancellationToken ct = default)
    {
        var user = await users.GetByEmailAsync(req.Email, ct);
        if (user is null || !hasher.Verify(req.Password, user.PasswordHash))
        {
            throw new DomainException("Email hoặc mật khẩu không đúng.");
        }

        if (user.Status == AccountStatus.Suspended)
        {
            throw new DomainException("Tài khoản đã bị khóa.");
        }
        if (user.Status == AccountStatus.PendingApproval)
        {
            throw new DomainException("Tài khoản Hợp tác xã đang chờ phê duyệt.");
        }

        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthResponse> RefreshAsync(RefreshRequest req, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(req.UserId, ct);
        if (user is null || user.Status != AccountStatus.Active ||
            user.RefreshTokenHash != jwt.HashToken(req.RefreshToken) ||
            user.RefreshTokenExpiresAt <= DateTime.UtcNow)
        {
            throw new DomainException("Refresh token không hợp lệ hoặc đã hết hạn.");
        }

        // Refresh Token Rotation: cấp cặp mới & vô hiệu hóa token cũ ngay lập tức
        return await IssueTokensAsync(user, ct);
    }

    public async Task LogoutAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct);
        if (user is null) 
        {
            return;
        }
        user.RevokeRefreshToken();
        await uow.SaveChangesAsync(ct);
    }

    public async Task<string?> ForgotPasswordAsync(ForgotPasswordRequest req, CancellationToken ct = default)
    {
        var user = await users.GetByEmailAsync(req.Email, ct);
        if (user is null)
        {
            return null;
        } // Không tiết lộ email có tồn tại hay không

        var rawToken = jwt.GenerateOpaqueToken();
        user.SetResetToken(jwt.HashToken(rawToken), DateTime.UtcNow.AddMinutes(15));
        await uow.SaveChangesAsync(ct);
        // shortcut: trả token trực tiếp để test Swagger/Postman; tích hợp SMTP email khi deploy production
        return rawToken;
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest req, CancellationToken ct = default)
    {
        var user = await users.GetByEmailAsync(req.Email, ct);
        if (user is null || user.ResetTokenHash != jwt.HashToken(req.ResetToken) || user.ResetTokenExpiresAt <= DateTime.UtcNow)
        {
            throw new DomainException("Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.");
        }

        if (req.NewPassword.Length < 6)
        {
            throw new DomainException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }

        user.ChangePassword(hasher.Hash(req.NewPassword));
        user.ClearResetToken();
        user.RevokeRefreshToken(); // Đổi mật khẩu xong ép đăng nhập lại
        await uow.SaveChangesAsync(ct);
    }

        public async Task<ProfileResponse> GetProfileAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw new DomainException("Không tìm thấy tài khoản.");
        return new ProfileResponse(user.Id, user.Email, user.FullName, user.Phone, user.Role.ToString(), user.Status.ToString());
    }

    public async Task UpdateProfileAsync(Guid userId, UpdateProfileRequest req, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(req.FullName))
        {
            throw new DomainException("Họ tên không được để trống.");
        }

        var user = await users.GetByIdAsync(userId, ct)
            ?? throw new DomainException("Không tìm thấy tài khoản.");

        user.UpdateProfile(req.FullName, req.Phone);
        await uow.SaveChangesAsync(ct);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequest req, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw new DomainException("Không tìm thấy tài khoản.");

        if (!hasher.Verify(req.CurrentPassword, user.PasswordHash))
        {
            throw new DomainException("Mật khẩu hiện tại không đúng.");
        }
        if (req.NewPassword.Length < 6)
        {
            throw new DomainException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }

        user.ChangePassword(hasher.Hash(req.NewPassword));
        user.RevokeRefreshToken(); // Đổi mật khẩu xong thu hồi phiên cũ
        await uow.SaveChangesAsync(ct);
    }

        public async Task<Guid> CreateStaffAccountAsync(CreateStaffRequest req, CancellationToken ct = default)
    {
        if (req.Password.Length < 6)
        {
            throw new DomainException("Mật khẩu phải có ít nhất 6 ký tự.");
        }
        if (await users.GetByEmailAsync(req.Email, ct) is not null)
        {
            throw new DomainException("Email này đã được sử dụng.");
        }

        var staff = User.Create(req.Email, hasher.Hash(req.Password), req.FullName, req.Phone, UserRole.Staff);
        await users.AddAsync(staff, ct);
        await uow.SaveChangesAsync(ct);
        return staff.Id;
    }

    public async Task<IReadOnlyList<ProfileResponse>> ListUsersAsync(UserRole? role, AccountStatus? status, CancellationToken ct = default) =>
        (await users.ListAsync(role, status, ct))
            .Select(u => new ProfileResponse(u.Id, u.Email, u.FullName, u.Phone, u.Role.ToString(), u.Status.ToString()))
            .ToList();

    public async Task SetAccountStatusAsync(Guid adminId, Guid targetUserId, SetAccountStatusRequest req, CancellationToken ct = default)
    {
        if (adminId == targetUserId)
        {
            throw new DomainException("Admin không thể tự thay đổi trạng thái tài khoản của chính mình.");
        }
        if (!Enum.IsDefined(req.Status))
        {
            throw new DomainException("Trạng thái tài khoản không hợp lệ.");
        }

        var target = await users.GetByIdAsync(targetUserId, ct)
            ?? throw new DomainException("Không tìm thấy tài khoản.");

        if (target.Role == UserRole.Admin)
        {
            throw new DomainException("Chỉ được thay đổi trạng thái cho Nhân viên, Hợp tác xã hoặc Người dùng.");
        }

        target.SetStatus(req.Status);
        if (req.Status == AccountStatus.Suspended)
        {
            target.RevokeRefreshToken(); // Khóa tài khoản -> cắt ngay phiên làm mới token
        }

        await uow.SaveChangesAsync(ct);
    }
    private async Task<AuthResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var access = jwt.GenerateAccessToken(user);
        var refresh = jwt.GenerateOpaqueToken();
        user.SetRefreshToken(jwt.HashToken(refresh), DateTime.UtcNow.AddDays(7));
        await uow.SaveChangesAsync(ct);
        return new AuthResponse(user.Id, user.Email, user.FullName, user.Role.ToString(), access, refresh);
    }
}