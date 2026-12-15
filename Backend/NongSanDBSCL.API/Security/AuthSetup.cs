using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.API.Security;

public static class AuthPolicies
{
    public const string CustomerOnly = "CustomerOnly";
    public const string CoopOnly = "CoopOnly";
    public const string StaffOnly = "StaffOnly";
    public const string AdminOnly = "AdminOnly";
    public const string CoopOrAdmin = "CoopOrAdmin";
}

public static class AuthSetup
{
    public static IServiceCollection AddJwtAndRbac(this IServiceCollection services, IConfiguration config)
    {
        var rawKey = config["Jwt:SecretKey"] ?? throw new InvalidOperationException("Thiếu cấu hình Jwt:SecretKey.");

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(opt =>
            {
                opt.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = config["Jwt:Issuer"],
                    ValidateAudience = true,
                    ValidAudience = config["Jwt:Audience"],
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(rawKey)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero // Hết hạn đúng 15 phút, không cộng thêm 5 phút mặc định
                };
            });

        services.AddAuthorizationBuilder()
            .AddPolicy(AuthPolicies.CustomerOnly, p => p.RequireRole(nameof(UserRole.Customer)))
            .AddPolicy(AuthPolicies.CoopOnly, p => p.RequireRole(nameof(UserRole.Cooperative)))
            .AddPolicy(AuthPolicies.StaffOnly, p => p.RequireRole(nameof(UserRole.Staff)))
            .AddPolicy(AuthPolicies.AdminOnly, p => p.RequireRole(nameof(UserRole.Admin)))
            .AddPolicy(AuthPolicies.CoopOrAdmin, p => p.RequireRole(nameof(UserRole.Cooperative), nameof(UserRole.Admin)));

        return services;
    }
}