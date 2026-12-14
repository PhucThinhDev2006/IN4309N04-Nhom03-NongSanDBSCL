using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Application.DTOs;

public sealed record RegisterRequest(string Email, string Password, string FullName, string Phone, UserRole Role);
public sealed record LoginRequest(string Email, string Password);
public sealed record RefreshRequest(Guid UserId, string RefreshToken);
public sealed record ForgotPasswordRequest(string Email);
public sealed record ResetPasswordRequest(string Email, string ResetToken, string NewPassword);
public sealed record AuthResponse(Guid UserId, string Email, string FullName, string Role, string AccessToken, string RefreshToken);