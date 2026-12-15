using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.Domain.Entities;

namespace NongSanDBSCL.Infrastructure.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Cooperative> Cooperatives => Set<Cooperative>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Certification> Certifications => Set<Certification>();
    public DbSet<HarvestBatch> HarvestBatches => Set<HarvestBatch>();
    public DbSet<CultivationLog> CultivationLogs => Set<CultivationLog>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<ViolationReport> ViolationReports => Set<ViolationReport>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Tự động quét mọi file IEntityTypeConfiguration<T> trong Infrastructure
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        if (Database.ProviderName?.Contains("Sqlite", StringComparison.OrdinalIgnoreCase) == true)
        {
            modelBuilder.Entity<HarvestBatch>().Property(x => x.RowVersion).ValueGeneratedNever();
        }
    }
}