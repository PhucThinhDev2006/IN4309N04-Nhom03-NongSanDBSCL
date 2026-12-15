using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Infrastructure.Data;

public static class DataSeeder
{
    public static async Task SeedAsync(AppDbContext db, IPasswordHasher hasher, CancellationToken ct = default)
    {
        if (EF.IsDesignTime) 
        {
            return;
        }
        if (await db.Users.AnyAsync(ct))
        {
            // Tự nâng cấp mật khẩu seed tạm (từ nhánh 3) sang Argon2id thật nếu DB cũ còn giữ
            var legacyUsers = await db.Users
                .Where(u => u.PasswordHash.StartsWith("TEMP_SEED_HASH"))
                .ToListAsync(ct);
            if (legacyUsers.Count > 0)
            {
                var realHash = hasher.Hash("Dbscl@123");
                foreach (var u in legacyUsers)
                    u.ChangePassword(realHash);
                await db.SaveChangesAsync(ct);
            }
            return;
        }

        var defaultHash = hasher.Hash("Dbscl@123");

        var admin = User.Create("admin@dbscl.vn", defaultHash, "Quản trị viên Hệ thống", "0901000001", UserRole.Admin);
        var staff = User.Create("staff@dbscl.vn", defaultHash, "Nhân viên Kiểm duyệt", "0901000002", UserRole.Staff);
        var coopUser = User.Create("htx.caolanh@dbscl.vn", defaultHash, "Đại diện HTX Cao Lãnh", "0901000003", UserRole.Cooperative);
        coopUser.SetStatus(AccountStatus.Active);
        var customer = User.Create("khach@dbscl.vn", defaultHash, "Nguyễn Văn Mua", "0901000004", UserRole.Customer);

        db.Users.AddRange(admin, staff, coopUser, customer);

        var coop = Cooperative.Create(coopUser.Id, "HTX Nông Sản Xoài Cao Lãnh", MekongProvince.DongThap, "Huyện Cao Lãnh, Đồng Tháp");
        db.Cooperatives.Add(coop);

        var mango = Product.Create(coop.Id, "Xoài Cát Chu Cao Lãnh", 65_000m, "kg");
        mango.Approve(staff.Id);
        var mangoCert = Certification.Create(mango.Id, CertificationType.VietGAP, "VG-DT-2026-001", new DateOnly(2027, 12, 31), "/uploads/certs/vg-dt-001.pdf");

        var readyBatch = HarvestBatch.Create(mango.Id, "XOAI-DT-2026", "VuHe2026", 50);
        readyBatch.AddLog(LogActivityType.Planting, new DateOnly(2026, 2, 1), 0, "Chăm sóc ra hoa đợt 1");
        readyBatch.AddLog(LogActivityType.Pesticide, new DateOnly(2026, 4, 1), 14, "Phun chế phẩm sinh học cách ly 14 ngày");
        readyBatch.SealAndHarvest(new DateOnly(2026, 4, 20));
        readyBatch.PublishForSale();

        var rice = Product.Create(coop.Id, "Gạo ST25 Sóc Trăng", 42_000m, "kg");
        rice.Approve(staff.Id);
        var riceCert = Certification.Create(rice.Id, CertificationType.OCOP, "OCOP-ST-2026-009", new DateOnly(2027, 12, 31), "/uploads/certs/ocop-st-009.pdf");

        var growingBatch = HarvestBatch.Create(rice.Id, "ST25-ST-2026", "DongXuan2026", 100);
        growingBatch.AddLog(LogActivityType.Pesticide, DateOnly.FromDateTime(DateTime.UtcNow), 14, "Phun thuốc sinh học mới nhất");

        db.Products.AddRange(mango, rice);
        db.Certifications.AddRange(mangoCert, riceCert);
        db.HarvestBatches.AddRange(readyBatch, growingBatch);

        await db.SaveChangesAsync(ct);
    }
}