using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Application.DTOs;

public sealed record RegisterRequest(string Email, string Password, string FullName, string Phone, UserRole Role);
public sealed record LoginRequest(string Email, string Password);
public sealed record RefreshRequest(Guid UserId, string RefreshToken);
public sealed record ForgotPasswordRequest(string Email);
public sealed record ResetPasswordRequest(string Email, string ResetToken, string NewPassword);
public sealed record AuthResponse(Guid UserId, string Email, string FullName, string Role, string AccessToken, string RefreshToken);
public sealed record ProfileResponse(Guid UserId, string Email, string FullName, string Phone, string Role, string Status);
public sealed record UpdateProfileRequest(string FullName, string Phone);
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);
public sealed record CreateStaffRequest(string Email, string Password, string FullName, string Phone);
public sealed record SetAccountStatusRequest(AccountStatus Status);