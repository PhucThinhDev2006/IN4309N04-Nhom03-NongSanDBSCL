using NongSanDBSCL.Domain.Entities;

namespace NongSanDBSCL.Application.Interfaces;

public interface IJwtTokenService
{
    string GenerateAccessToken(User user);
    string GenerateOpaqueToken();
    string HashToken(string rawToken);
}