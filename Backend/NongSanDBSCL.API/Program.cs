using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Infrastructure;
using NongSanDBSCL.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddJwtAndRbac(builder.Configuration);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    using var scope = app.Services.CreateScope();
    await DataSeeder.SeedAsync(
        scope.ServiceProvider.GetRequiredService<AppDbContext>(),
        scope.ServiceProvider.GetRequiredService<IPasswordHasher>());
}

app.UseHttpsRedirection();
app.UseAuthentication(); // Bắt buộc đứng TRƯỚC UseAuthorization
app.UseAuthorization();
app.MapControllers();
app.Run();