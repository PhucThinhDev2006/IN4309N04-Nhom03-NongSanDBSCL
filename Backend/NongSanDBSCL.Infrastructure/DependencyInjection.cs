using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Interfaces;
using NongSanDBSCL.Domain.Pricing;
using NongSanDBSCL.Infrastructure.Data;
using NongSanDBSCL.Infrastructure.Repositories;
using NongSanDBSCL.Infrastructure.Security;
using NongSanDBSCL.Application.Services;

namespace NongSanDBSCL.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<AppDbContext>(opt =>
            opt.UseSqlServer(config.GetConnectionString("DefaultConnection")));

        services.AddScoped(typeof(IRepository<>), typeof(EfRepository<>));
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IHarvestBatchRepository, HarvestBatchRepository>();
        services.AddScoped<IOrderRepository, OrderRepository>();
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();

        services.AddSingleton<IShippingFeeStrategy>(_ => new MekongShippingFeeStrategy());
        services.AddSingleton<ICommissionPolicy>(_ => new StandardCommissionPolicy());
        services.AddSingleton<IPasswordHasher, Argon2PasswordHasher>();

        services.AddSingleton<IJwtTokenService, JwtTokenService>();
        services.AddScoped<AuthService>();

        services.AddScoped<ICooperativeRepository, CooperativeRepository>();

        services.AddScoped<CoopCatalogService>();

        services.AddScoped<IProductModerationRepository, ProductModerationRepository>();

        services.AddScoped<TraceabilityService>();

        services.AddScoped<IStorefrontQueries, StorefrontQueries>();

        services.AddScoped<IReviewRepository, ReviewRepository>();
        services.AddScoped<OrderService>();

        services.AddScoped<IViolationReportRepository, ViolationReportRepository>();
        services.AddScoped<OperationsService>();

        services.AddScoped<IReportQueries, ReportQueries>();
        return services;
    }
}