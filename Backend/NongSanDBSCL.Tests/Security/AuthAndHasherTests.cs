using Moq;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;
using NongSanDBSCL.Infrastructure.Security;

namespace NongSanDBSCL.Tests.Security;

public sealed class AuthAndHasherTests
{
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly Mock<IPasswordHasher> _hasher = new();
    private readonly Mock<IJwtTokenService> _jwt = new();

    private AuthService CreateService()
    {
        _jwt.Setup(j => j.GenerateAccessToken(It.IsAny<User>())).Returns("access-jwt");
        _jwt.Setup(j => j.HashToken(It.IsAny<string>())).Returns<string>(raw => $"HASH:{raw}");
        return new AuthService(_users.Object, _uow.Object, _hasher.Object, _jwt.Object);
    }

    [Fact]
    public void Argon2Hasher_SaltedHash_VerifiesCorrectAndRejectsWrong()
    {
        var hasher = new Argon2PasswordHasher();

        var h1 = hasher.Hash("Dbscl@123");
        var h2 = hasher.Hash("Dbscl@123");

        Assert.NotEqual(h1, h2); // Salt 16 byte khác nhau mỗi lần băm
        Assert.True(hasher.Verify("Dbscl@123", h1));
        Assert.False(hasher.Verify("WrongPass", h1));
        Assert.False(hasher.Verify("Dbscl@123", "invalid-format"));
    }

    [Theory]
    [InlineData(UserRole.Staff)]
    [InlineData(UserRole.Admin)]
    public async Task Register_DisallowedRole_ThrowsDomainException(UserRole role)
    {
        var svc = CreateService();
        var req = new RegisterRequest("hack@dbscl.vn", "123456", "Hacker", "0900", role);

        await Assert.ThrowsAsync<DomainException>(() => svc.RegisterAsync(req));
    }

    [Fact]
    public async Task Login_SuspendedAccount_ThrowsDomainException()
    {
        var user = User.Create("user@dbscl.vn", "HASH", "Khách", "0901", UserRole.Customer);
        user.SetStatus(AccountStatus.Suspended);
        _users.Setup(r => r.GetByEmailAsync(user.Email, default)).ReturnsAsync(user);
        _hasher.Setup(h => h.Verify("123456", "HASH")).Returns(true);

        var svc = CreateService();

        await Assert.ThrowsAsync<DomainException>(() => svc.LoginAsync(new LoginRequest(user.Email, "123456")));
    }

    [Fact]
    public async Task Login_ActiveUser_ReturnsTokensAndStoresHashedRefresh()
    {
        var user = User.Create("khach@dbscl.vn", "HASH", "Khách", "0901", UserRole.Customer);
        _users.Setup(r => r.GetByEmailAsync(user.Email, default)).ReturnsAsync(user);
        _hasher.Setup(h => h.Verify("123456", "HASH")).Returns(true);
        _jwt.Setup(j => j.GenerateOpaqueToken()).Returns("raw-refresh-1");

        var res = await CreateService().LoginAsync(new LoginRequest(user.Email, "123456"));

        Assert.Equal("access-jwt", res.AccessToken);
        Assert.Equal("raw-refresh-1", res.RefreshToken);
        Assert.Equal("HASH:raw-refresh-1", user.RefreshTokenHash); // DB chỉ lưu hash, không lưu raw
    }

    [Fact]
    public async Task Refresh_RotatesTokenAndRejectsReusedOldToken()
    {
        var user = User.Create("khach@dbscl.vn", "HASH", "Khách", "0901", UserRole.Customer);
        user.SetRefreshToken("HASH:old-token", DateTime.UtcNow.AddDays(1));
        _users.Setup(r => r.GetByIdAsync(user.Id, default)).ReturnsAsync(user);
        _jwt.Setup(j => j.GenerateOpaqueToken()).Returns("new-token");

        var svc = CreateService();
        var refreshed = await svc.RefreshAsync(new RefreshRequest(user.Id, "old-token"));

        Assert.Equal("new-token", refreshed.RefreshToken);
        Assert.Equal("HASH:new-token", user.RefreshTokenHash);
        // Dùng lại token cũ lần 2 phải bị chặn (Refresh Token Rotation)
        await Assert.ThrowsAsync<DomainException>(() => svc.RefreshAsync(new RefreshRequest(user.Id, "old-token")));
    }

    [Fact]
    public async Task ResetPassword_ValidToken_UpdatesHashAndRevokesRefresh()
    {
        var user = User.Create("khach@dbscl.vn", "OLD_HASH", "Khách", "0901", UserRole.Customer);
        user.SetRefreshToken("HASH:session", DateTime.UtcNow.AddDays(1));
        user.SetResetToken("HASH:reset-123", DateTime.UtcNow.AddMinutes(10));
        _users.Setup(r => r.GetByEmailAsync(user.Email, default)).ReturnsAsync(user);
        _hasher.Setup(h => h.Hash("NewPass@123")).Returns("NEW_HASH");

        await CreateService().ResetPasswordAsync(new ResetPasswordRequest(user.Email, "reset-123", "NewPass@123"));

        Assert.Equal("NEW_HASH", user.PasswordHash);
        Assert.Null(user.ResetTokenHash);
        Assert.Null(user.RefreshTokenHash); // Ép đăng nhập lại sau khi đặt lại mật khẩu
    }

    [Fact]
    public async Task ChangePassword_WrongCurrentPassword_ThrowsDomainException()
    {
        var user = User.Create("khach@dbscl.vn", "HASH", "Khách", "0901", UserRole.Customer);
        _users.Setup(r => r.GetByIdAsync(user.Id, default)).ReturnsAsync(user);
        _hasher.Setup(h => h.Verify("wrong", "HASH")).Returns(false);

        await Assert.ThrowsAsync<DomainException>(() =>
            CreateService().ChangePasswordAsync(user.Id, new ChangePasswordRequest("wrong", "NewPass@123")));
    }
}