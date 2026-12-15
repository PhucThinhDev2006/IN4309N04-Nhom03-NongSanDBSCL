using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.API.Middleware;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Infrastructure;
using NongSanDBSCL.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173", "http://localhost:3000"];

builder.Services.AddCors(opt => opt.AddPolicy("Frontend", p =>
    p.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddJwtAndRbac(builder.Configuration);

var app = builder.Build();

app.UseExceptionHandler(); // Luôn đặt đầu pipeline để bắt mọi lỗi bên dưới

var autoMigrate = app.Environment.IsDevelopment()
    || builder.Configuration.GetValue<bool>("Database:AutoMigrateAndSeed");

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

if (autoMigrate && !app.Environment.IsEnvironment("Testing"))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsRelational())
        await db.Database.MigrateAsync();
    await DataSeeder.SeedAsync(
        db,
        scope.ServiceProvider.GetRequiredService<IPasswordHasher>());
}

if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("RENDER")))
{
    app.UseHttpsRedirection();
}
app.UseCors("Frontend"); // Đặt TRƯỚC UseAuthentication để preflight OPTIONS không bị chặn
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/healthz", () => Results.Ok(new { status = "ok", utc = DateTime.UtcNow }));
app.MapControllers();
app.Run();
public partial class Program;