using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NongSanDBSCL.Domain.Entities;

namespace NongSanDBSCL.Infrastructure.Data.Configurations;

public sealed class UserConfig : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        b.Property(x => x.Email).HasMaxLength(256).IsRequired();
        b.Property(x => x.PasswordHash).HasMaxLength(512).IsRequired();
        b.Property(x => x.FullName).HasMaxLength(150).IsRequired();
        b.Property(x => x.Phone).HasMaxLength(20);
        b.HasIndex(x => x.Email).IsUnique();
    }
}

public sealed class CooperativeConfig : IEntityTypeConfiguration<Cooperative>
{
    public void Configure(EntityTypeBuilder<Cooperative> b)
    {
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.Address).HasMaxLength(300).IsRequired();
        b.HasOne<User>().WithMany().HasForeignKey(x => x.OwnerUserId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ProductConfig : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> b)
    {
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.Unit).HasMaxLength(30).IsRequired();
        b.Property(x => x.UnitPrice).HasPrecision(18, 2);
        b.Property(x => x.RejectReason).HasMaxLength(500);
        b.HasOne<Cooperative>().WithMany().HasForeignKey(x => x.CooperativeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.ApprovedByStaffId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class CertificationConfig : IEntityTypeConfiguration<Certification>
{
    public void Configure(EntityTypeBuilder<Certification> b)
    {
        b.Property(x => x.CertificateNumber).HasMaxLength(100).IsRequired();
        b.Property(x => x.DocumentUrl).HasMaxLength(500).IsRequired();
        b.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class HarvestBatchConfig : IEntityTypeConfiguration<HarvestBatch>
{
    public void Configure(EntityTypeBuilder<HarvestBatch> b)
    {
        b.ToTable(t => t.HasCheckConstraint("CK_HarvestBatches_AvailableQuantity", "[AvailableQuantity] >= 0"));
        b.Property(x => x.BatchCode).HasMaxLength(64).IsRequired();
        b.Property(x => x.Season).HasMaxLength(100).IsRequired();
        b.Property(x => x.QrCode).HasMaxLength(100);
        b.Property(x => x.RecallReason).HasMaxLength(500);
        b.Property(x => x.RowVersion).IsRowVersion(); // Khóa đồng thời SQL Server chống Race Condition

        b.HasIndex(x => x.BatchCode).IsUnique();
        // SQL Server xem nhiều NULL là trùng nếu thiếu HasFilter
        b.HasIndex(x => x.QrCode).IsUnique().HasFilter("[QrCode] IS NOT NULL");

        b.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Logs).WithOne().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
        b.Navigation(x => x.Logs).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

public sealed class CultivationLogConfig : IEntityTypeConfiguration<CultivationLog>
{
    public void Configure(EntityTypeBuilder<CultivationLog> b)
    {
        b.ToTable(t => t.HasCheckConstraint("CK_CultivationLogs_QuarantineDays", "[QuarantineDays] >= 0"));
        b.Property(x => x.Note).HasMaxLength(1000).IsRequired();
    }
}

public sealed class OrderConfig : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> b)
    {
        b.Property(x => x.IdempotencyKey).HasMaxLength(100).IsRequired();
        b.Property(x => x.ShippingAddress).HasMaxLength(300).IsRequired();
        b.Property(x => x.Subtotal).HasPrecision(18, 2);
        b.Property(x => x.ShippingFee).HasPrecision(18, 2);
        b.Property(x => x.CommissionFee).HasPrecision(18, 2);

        // Chống tạo 2 đơn hàng trùng lặp ở mức SQL Server
        b.HasIndex(x => new { x.CustomerId, x.IdempotencyKey }).IsUnique();

        b.HasOne<User>().WithMany().HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Items).WithOne().HasForeignKey("OrderId").OnDelete(DeleteBehavior.Cascade);
        b.Navigation(x => x.Items).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

public sealed class OrderItemConfig : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> b)
    {
        b.Property(x => x.UnitPrice).HasPrecision(18, 2);
        b.HasOne<HarvestBatch>().WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ReviewConfig : IEntityTypeConfiguration<Review>
{
    public void Configure(EntityTypeBuilder<Review> b)
    {
        b.ToTable(t => t.HasCheckConstraint("CK_Reviews_Rating", "[Rating] >= 1 AND [Rating] <= 5"));
        b.Property(x => x.Comment).HasMaxLength(1000);
        // Mỗi sản phẩm trong 1 đơn chỉ được đánh giá tối đa 1 lần
        b.HasIndex(x => new { x.OrderId, x.ProductId }).IsUnique();
        b.HasOne<Order>().WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ViolationReportConfig : IEntityTypeConfiguration<ViolationReport>
{
    public void Configure(EntityTypeBuilder<ViolationReport> b)
    {
        b.Property(x => x.Reason).HasMaxLength(1000).IsRequired();
        b.Property(x => x.ResolutionNote).HasMaxLength(1000);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.ReporterUserId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Cooperative>().WithMany().HasForeignKey(x => x.CooperativeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<HarvestBatch>().WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.HandledByStaffId).OnDelete(DeleteBehavior.Restrict);
    }
}