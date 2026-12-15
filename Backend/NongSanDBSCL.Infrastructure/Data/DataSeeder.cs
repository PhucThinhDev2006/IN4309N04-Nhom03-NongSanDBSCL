using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Infrastructure.Data;

public static class DataSeeder
{
    public static async Task SeedAsync(AppDbContext db, IPasswordHasher hasher, CancellationToken ct = default)
    {
        if (EF.IsDesignTime) return;

        var defaultHash = hasher.Hash("Dbscl@123");

        // 1. Nâng cấp mật khẩu seed tạm (nếu DB cũ từ nhánh 3 còn giữ)
        var legacyUsers = await db.Users
            .Where(u => u.PasswordHash.StartsWith("TEMP_SEED_HASH"))
            .ToListAsync(ct);
        if (legacyUsers.Count > 0)
        {
            foreach (var u in legacyUsers)
                u.ChangePassword(defaultHash);
            await db.SaveChangesAsync(ct);
        }

        // 2. Tạo 4 tài khoản lõi nếu DB trống
        User? staff = await db.Users.FirstOrDefaultAsync(u => u.Email == "staff@dbscl.vn", ct);
        if (staff is null)
        {
            var admin = User.Create("admin@dbscl.vn", defaultHash, "Quản trị viên Hệ thống", "0901000001", UserRole.Admin);
            staff = User.Create("staff@dbscl.vn", defaultHash, "Nhân viên Kiểm duyệt", "0901000002", UserRole.Staff);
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

        // 3. Seed idempotent: 13 tỉnh ĐBSCL x 20 đặc sản/tỉnh = 260 sản phẩm đạt chuẩn + tem QR sẵn bán
        await SeedMekongCatalogAsync(db, defaultHash, staff.Id, ct);
    }

    private static async Task SeedMekongCatalogAsync(AppDbContext db, string defaultHash, Guid staffId, CancellationToken ct)
    {
        var existingBatchCodes = (await db.HarvestBatches.AsNoTracking().Select(b => b.BatchCode).ToListAsync(ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        // Nếu đã seed đủ bộ 13 tỉnh rồi thì bỏ qua ngay (nhanh < 5ms)
        if (existingBatchCodes.Contains("NS-VL-2026-20")) return;

        var existingCoops = await db.Cooperatives.ToListAsync(ct);
        var existingUsers = await db.Users.AsNoTracking().Select(u => u.Email).ToListAsync(ct);
        var emailSet = existingUsers.ToHashSet(StringComparer.OrdinalIgnoreCase);

        var certTypes = new[] { CertificationType.VietGAP, CertificationType.GlobalGAP, CertificationType.OCOP, CertificationType.Organic };
        var certPrefix = new[] { "VG", "GG", "OCOP", "ORG" };

        var provinces = GetMekongProvinceCatalog();

        foreach (var p in provinces)
        {
            var coop = existingCoops.FirstOrDefault(c => c.Province == p.Province);
            if (coop is null)
            {
                var email = $"htx.{p.Code.ToLowerInvariant()}@dbscl.vn";
                User owner;
                if (!emailSet.Contains(email))
                {
                    owner = User.Create(email, defaultHash, $"Đại diện {p.CoopName}", $"0902{(int)p.Province:D6}", UserRole.Cooperative);
                    owner.SetStatus(AccountStatus.Active);
                    db.Users.Add(owner);
                    emailSet.Add(email);
                }
                else
                {
                    owner = await db.Users.FirstAsync(u => u.Email == email, ct);
                }

                coop = Cooperative.Create(owner.Id, p.CoopName, p.Province, p.Address);
                db.Cooperatives.Add(coop);
                existingCoops.Add(coop);
            }

            for (var i = 0; i < p.Products.Length; i++)
            {
                var batchCode = $"NS-{p.Code}-2026-{i + 1:D2}";
                if (existingBatchCodes.Contains(batchCode)) continue;

                var item = p.Products[i];
                var certIdx = (i + (int)p.Province) % certTypes.Length;

                var product = Product.Create(coop.Id, item.Name, item.Price, item.Unit);
                product.Approve(staffId);

                var cert = Certification.Create(
                    product.Id,
                    certTypes[certIdx],
                    $"{certPrefix[certIdx]}-{p.Code}-2026-{i + 1:D3}",
                    new DateOnly(2027, 12, 31),
                    $"/uploads/certs/{p.Code.ToLowerInvariant()}-{i + 1:D2}.pdf");

                var batch = HarvestBatch.Create(product.Id, batchCode, "VuHe2026", 40 + (i % 5) * 15);
                batch.AddLog(LogActivityType.Planting, new DateOnly(2026, 1, 15), 0, $"Xuống giống và chăm sóc vườn {p.CoopName}");
                batch.AddLog(LogActivityType.Fertilizing, new DateOnly(2026, 2, 20), 0, "Bón phân hữu cơ vi sinh định kỳ");
                batch.AddLog(LogActivityType.Pesticide, new DateOnly(2026, 3, 25), 14, "Phun chế phẩm sinh học đạt chuẩn an toàn, cách ly 14 ngày");
                batch.SealAndHarvest(new DateOnly(2026, 4, 15));
                batch.PublishForSale();

                db.Products.Add(product);
                db.Certifications.Add(cert);
                db.HarvestBatches.Add(batch);
                existingBatchCodes.Add(batchCode);
            }
        }

        await db.SaveChangesAsync(ct);
    }

    private sealed record SeedItem(string Name, decimal Price, string Unit);
    private sealed record ProvinceSeed(MekongProvince Province, string Code, string CoopName, string Address, SeedItem[] Products);

    private static ProvinceSeed[] GetMekongProvinceCatalog() =>
    [
        new(MekongProvince.CanTho, "CT", "HTX Nông sản Sạch Phong Điền", "Huyện Phong Điền, Cần Thơ",
        [
            new("Dâu Hạ Châu Phong Điền", 55_000, "kg"),
            new("Vú Sữa Bơ Hồng Cần Thơ", 68_000, "kg"),
            new("Sầu Riêng Ri6 Phong Điền", 135_000, "kg"),
            new("Chôm Chôm Java Cồn Sơn", 45_000, "kg"),
            new("Nhãn Ido Ô Môn", 52_000, "kg"),
            new("Cam Mật Phong Điền", 42_000, "kg"),
            new("Mận An Phước Thới Lai", 48_000, "kg"),
            new("Gạo Thơm Jasmine Cờ Đỏ", 29_000, "kg"),
            new("Bưởi Năm Roi Bình Thủy", 58_000, "kg"),
            new("Xoài Cát Hòa Lộc Ô Môn", 82_000, "kg"),
            new("Mít Thái Siêu Sớm Cái Răng", 36_000, "kg"),
            new("Ổi Nữ Hoàng Phong Điền", 32_000, "kg"),
            new("Thanh Nhãn Cần Thơ", 75_000, "kg"),
            new("Cóc Thái Giòn Thới Lai", 28_000, "kg"),
            new("Dưa Lưới Công Nghệ Cao Bình Thủy", 72_000, "kg"),
            new("Rau Muống Hạt Hữu Cơ Cái Răng", 22_000, "bó"),
            new("Nấm Bào Ngư Xám Ô Môn", 65_000, "kg"),
            new("Khô Cá Lóc Đồng Thới Lai", 260_000, "kg"),
            new("Mật Ong Hoa Nhãn Phong Điền", 195_000, "chai 500ml"),
            new("Ca Cao Nguyên Chất Phong Điền", 165_000, "hộp 250g"),
        ]),
        new(MekongProvince.AnGiang, "AG", "HTX Nông sản Bảy Núi Tịnh Biên", "Thị xã Tịnh Biên, An Giang",
        [
            new("Xoài Keo Tịnh Biên", 38_000, "kg"),
            new("Xoài Cát Hòa Lộc Chợ Mới", 85_000, "kg"),
            new("Đường Thốt Nốt Nguyên Chất Tri Tôn", 95_000, "hũ 1kg"),
            new("Thốt Nốt Tươi Tách Hạt Bảy Núi", 75_000, "kg"),
            new("Gạo Nàng Nhen Bảy Núi", 46_000, "kg"),
            new("Gạo Lứt Huyết Rồng Thoại Sơn", 44_000, "kg"),
            new("Nếp Phú Tân Hạt Tròn", 36_000, "kg"),
            new("Sầu Riêng Khánh Bình An Phú", 130_000, "kg"),
            new("Mãng Cầu Xiêm Chợ Mới", 54_000, "kg"),
            new("Bưởi Da Xanh Tân Châu", 62_000, "kg"),
            new("Chuối Xiêm Sấy Dẻo Tịnh Biên", 88_000, "túi 500g"),
            new("Khô Cá Tra Phồng Châu Đốc", 240_000, "kg"),
            new("Khô Cá Sặc Bổi Thoại Sơn", 290_000, "kg"),
            new("Mắm Cá Linh Châu Đốc OCOP", 135_000, "hũ 500g"),
            new("Hạt Đười Ươi Bay Bảy Núi", 320_000, "kg"),
            new("Trà Mãng Cầu Xiêm Chợ Mới", 145_000, "hộp 250g"),
            new("Nấm Rơm Sạch Châu Thành", 90_000, "kg"),
            new("Dưa Hấu Hắc Mỹ Nhân Phú Tân", 26_000, "kg"),
            new("Đậu Phộng Tươi Tri Tôn", 48_000, "kg"),
            new("Mật Hoa Thốt Nốt Cô Đặc", 125_000, "chai 500ml"),
        ]),
        new(MekongProvince.BacLieu, "BL", "HTX Lúa Tôm & Đặc sản Hồng Dân", "Huyện Hồng Dân, Bạc Liêu",
        [
            new("Gạo Một Bụi Đỏ Hồng Dân", 42_000, "kg"),
            new("Gạo Tài Nguyên Vĩnh Lợi", 35_000, "kg"),
            new("Gạo Lúa Tôm ST24 Phước Long", 40_000, "kg"),
            new("Nhãn Bạc Liêu Vườn Cổ", 64_000, "kg"),
            new("Xoài Tứ Quý Đông Hải", 44_000, "kg"),
            new("Thanh Long Ruột Trắng Hòa Bình", 34_000, "kg"),
            new("Muối Hạt Sạch Đông Hải", 28_000, "kg"),
            new("Muối Tôm Tây Ninh - Bạc Liêu OCOP", 75_000, "hũ 500g"),
            new("Tôm Khô Đất Vĩnh Hậu", 680_000, "kg"),
            new("Khô Cá Kèo Đông Hải", 340_000, "kg"),
            new("Khô Cá Đù Một Nắng Gành Hào", 210_000, "kg"),
            new("Củ Cải Muối Xá Bấu Bạc Liêu", 65_000, "hũ 500g"),
            new("Mãng Cầu Ta Giá Rai", 58_000, "kg"),
            new("Ổi Lê Đài Loan Vĩnh Lợi", 30_000, "kg"),
            new("Dưa Leo Sạch Nhà Màng Hòa Bình", 29_000, "kg"),
            new("Hành Tím Vĩnh Trạch Đông", 55_000, "kg"),
            new("Bồn Bồn Muối Chua Phước Long", 72_000, "hũ 500g"),
            new("Rau Cần Nước Hữu Cơ Hồng Dân", 26_000, "bó"),
            new("Mật Ong Rừng Tràm Giá Rai", 240_000, "chai 500ml"),
            new("Bánh Phồng Tôm Bạc Liêu 60% Tôm", 145_000, "hộp 500g"),
        ]),
        new(MekongProvince.BenTre, "BT", "HTX Trái cây Sạch Chợ Lách", "Huyện Chợ Lách, Bến Tre",
        [
            new("Bưởi Da Xanh Bến Tre Loại 1", 68_000, "kg"),
            new("Sầu Riêng Ri6 Cái Mơn", 145_000, "kg"),
            new("Sầu Riêng Monthong Chợ Lách", 165_000, "kg"),
            new("Chôm Chôm Rong Riêng Chợ Lách", 56_000, "kg"),
            new("Chôm Chôm Thái Cái Mơn", 48_000, "kg"),
            new("Măng Cụt Cái Mơn Chính Vụ", 85_000, "kg"),
            new("Dừa Xiêm Xanh Uống Nước Giồng Trôm", 18_000, "trái"),
            new("Dừa Dứa Thơm Bến Tre", 26_000, "trái"),
            new("Dừa Sáp Cầu Kè - Bến Tre", 195_000, "trái"),
            new("Dầu Dừa Ép Lạnh Hữu Cơ Mỏ Cày", 155_000, "chai 250ml"),
            new("Mật Hoa Dừa Hữu Cơ Bến Tre", 135_000, "chai 375ml"),
            new("Nhãn Xuồng Cơm Vàng Bình Đại", 72_000, "kg"),
            new("Bòn Bon Chợ Lách Ngọt Thanh", 62_000, "kg"),
            new("Cam Xoàn Châu Thành", 49_000, "kg"),
            new("Tắc Không Hạt Ba Tri", 32_000, "kg"),
            new("Chuối Đập Dừa Sấy Giòn", 65_000, "túi 300g"),
            new("Kẹo Dừa Sáp Ít Ngọt OCOP", 85_000, "hộp 400g"),
            new("Gạo Sạch Ba Tri", 33_000, "kg"),
            new("Nấm Mối Đen Nuôi Cấy Châu Thành", 280_000, "kg"),
            new("Bột Ca Cao Hữu Cơ Châu Thành", 170_000, "hộp 250g"),
        ]),
        new(MekongProvince.CaMau, "CM", "HTX Rừng Sinh Thái U Minh Hạ", "Huyện U Minh, Cà Mau",
        [
            new("Mật Ong Rừng Tràm U Minh Hạ", 380_000, "chai 500ml"),
            new("Tôm Khô Rạch Gốc Loại Đặc Biệt", 790_000, "kg"),
            new("Tôm Khô Sinh Thái Ngọc Hiển", 690_000, "kg"),
            new("Gạo Lúa Tôm Hữu Cơ Thới Bình", 44_000, "kg"),
            new("Gạo Tím Than Cà Mau", 48_000, "kg"),
            new("Khô Cá Bổi U Minh Loại 1", 320_000, "kg"),
            new("Khô Cá Lóc Đồng Trần Văn Thời", 275_000, "kg"),
            new("Khô Cá Khoai Cà Mau", 460_000, "kg"),
            new("Bồn Bồn Muối Chua Cái Nước", 75_000, "hũ 500g"),
            new("Bánh Phồng Tôm Năm Căn", 155_000, "hộp 500g"),
            new("Mắm Tôm Chua Rạch Gốc", 120_000, "hũ 500g"),
            new("Mắm Ba Khía Rạch Gốc", 135_000, "hũ 500g"),
            new("Chuối Khô Ép Ép Nắng Trần Văn Thời", 70_000, "kg"),
            new("Dâu Xiêm U Minh", 45_000, "kg"),
            new("Cam Sành Thới Bình", 39_000, "kg"),
            new("Khóm Tắc Cậu - Cà Mau", 28_000, "trái"),
            new("Đậu Bắp Xanh Đầm Dơi", 25_000, "kg"),
            new("Rau Nhút Sạch Cái Nước", 24_000, "bó"),
            new("Chả Cá Phi Thới Bình", 145_000, "kg"),
            new("Cua Biển Năm Căn Gạch Son", 490_000, "kg"),
        ]),
        new(MekongProvince.DongThap, "DT", "HTX Nông Sản Xoài Cao Lãnh", "Huyện Cao Lãnh, Đồng Tháp",
        [
            new("Xoài Cát Chu Vàng Cao Lãnh", 68_000, "kg"),
            new("Xoài Cát Hòa Lộc Mỹ Xương", 88_000, "kg"),
            new("Xoài Tượng Da Xanh Thanh Bình", 42_000, "kg"),
            new("Quýt Hồng Lai Vung Chính Vụ", 78_000, "kg"),
            new("Quýt Đường Lai Vung", 56_000, "kg"),
            new("Cam Xoàn Lai Vung", 52_000, "kg"),
            new("Nhãn Châu Thành Đồng Tháp", 49_000, "kg"),
            new("Hạt Sen Sấy Giòn Tháp Mười", 165_000, "hộp 500g"),
            new("Trà Tim Sen Tháp Mười OCOP", 125_000, "hộp 150g"),
            new("Sữa Hạt Sen Tươi Tháp Mười", 95_000, "lốc 4 chai"),
            new("Củ Ấu Tươi Lấp Vò", 42_000, "kg"),
            new("Khoai Môn Lấp Vò Dẻo Bùi", 48_000, "kg"),
            new("Gạo Huyết Rồng Hồng Ngự", 43_000, "kg"),
            new("Gạo Lứt Tím Than Tam Nông", 46_000, "kg"),
            new("Khô Cá Lóc Phú Thọ Tam Nông", 285_000, "kg"),
            new("Khô Cá Chạch Đồng Hồng Ngự", 350_000, "kg"),
            new("Bột Gạo Lọc Sa Đéc", 45_000, "kg"),
            new("Hủ Tiếu Khô Sa Đéc Truyền Thống", 58_000, "gói 500g"),
            new("Ớt Chỉ Thiên Thanh Bình", 62_000, "kg"),
            new("Xoài Sấy Dẻo Cao Lãnh Ít Đường", 115_000, "túi 300g"),
        ]),
        new(MekongProvince.HauGiang, "HG", "HTX Khóm Cầu Đúc & Trái Cây Vị Thanh", "TP. Vị Thanh, Hậu Giang",
        [
            new("Khóm Cầu Đúc Hậu Giang", 29_000, "trái"),
            new("Bưởi Năm Roi Phú Hữu", 58_000, "kg"),
            new("Cam Sành Ngã Bảy", 38_000, "kg"),
            new("Quýt Đường Long Trị", 55_000, "kg"),
            new("Chanh Không Hạt Châu Thành", 34_000, "kg"),
            new("Mãng Cầu Xiêm Phụng Hiệp", 52_000, "kg"),
            new("Sầu Riêng Ri6 Châu Thành A", 138_000, "kg"),
            new("Mít Không Hạt Phụng Hiệp", 65_000, "kg"),
            new("Gạo Thơm Nàng Hoa Vị Thủy", 34_000, "kg"),
            new("Gạo ST25 Hậu Giang", 41_000, "kg"),
            new("Chả Cá Thác Lác Rút Xương Hậu Giang", 245_000, "kg"),
            new("Cá Thác Lác Cườm Tươi Vị Thanh", 195_000, "kg"),
            new("Mứt Khóm Cầu Đúc OCOP", 95_000, "hũ 400g"),
            new("Nước Ép Khóm Nguyên Chất Vị Thanh", 85_000, "lốc 4 chai"),
            new("Trà Mãng Cầu Phụng Hiệp", 140_000, "hộp 250g"),
            new("Ổi Ruby Ruột Đỏ Ngã Bảy", 42_000, "kg"),
            new("Dưa Hấu Không Hạt Long Mỹ", 28_000, "kg"),
            new("Bí Đao Xanh Vị Thủy", 22_000, "kg"),
            new("Rau Nhút Tươi Phụng Hiệp", 25_000, "bó"),
            new("Mật Ong Hoa Tràm Lung Ngọc Hoàng", 260_000, "chai 500ml"),
        ]),
        new(MekongProvince.KienGiang, "KG", "HTX Nông sản & Tiêu Hữu Cơ Phú Quốc", "TP. Phú Quốc & Châu Thành, Kiên Giang",
        [
            new("Tiêu Đen Hạt Chín Phú Quốc", 245_000, "hũ 500g"),
            new("Tiêu Đỏ Chín Cây Phú Quốc", 320_000, "hũ 500g"),
            new("Tiêu Sọ Trắng Phú Quốc", 295_000, "hũ 500g"),
            new("Khóm Tắc Cậu Châu Thành", 30_000, "trái"),
            new("Gạo Lúa Tôm An Minh", 42_000, "kg"),
            new("Gạo Lứt Đỏ Hữu Cơ U Minh Thượng", 45_000, "kg"),
            new("Gạo Thơm Đài Thơm 8 Hòn Đất", 31_000, "kg"),
            new("Nước Mắm Cốt Nhĩ Phú Quốc 40 Độ Đạm", 195_000, "chai 500ml"),
            new("Mật Sim Rừng Phú Quốc", 165_000, "chai 500ml"),
            new("Nấm Tràm Khô Phú Quốc", 380_000, "túi 250g"),
            new("Khô Cá Thiều Tẩm Gia Vị Hà Tiên", 340_000, "kg"),
            new("Khô Mực Câu Phú Quốc Loại 1", 890_000, "kg"),
            new("Tôm Khô Biển Kiên Hải", 720_000, "kg"),
            new("Chuối Xiêm Đen U Minh Thượng", 28_000, "nải"),
            new("Mít Thái Giồng Riềng", 35_000, "kg"),
            new("Bưởi Da Xanh Gò Quao", 60_000, "kg"),
            new("Dưa Lưới Ruột Cam Rạch Giá", 74_000, "kg"),
            new("Khoai Lang Bí Tân Hiệp", 32_000, "kg"),
            new("Đậu Xanh Hạt Giồng Riềng", 54_000, "kg"),
            new("Mật Ong Rừng U Minh Thượng", 340_000, "chai 500ml"),
        ]),
        new(MekongProvince.LongAn, "LA", "HTX Thanh Long & Gạo Thơm Châu Thành", "Huyện Châu Thành, Long An",
        [
            new("Thanh Long Ruột Đỏ Châu Thành", 42_000, "kg"),
            new("Thanh Long Ruột Trắng Tầm Vu", 32_000, "kg"),
            new("Thanh Long Vỏ Vàng Long An", 78_000, "kg"),
            new("Gạo Nàng Thơm Chợ Đào Cần Đước", 48_000, "kg"),
            new("Gạo ST25 Cần Giuộc", 42_000, "kg"),
            new("Chanh Không Hạt Bến Lức", 34_000, "kg"),
            new("Dưa Hấu Long Trì Đỏ Ngọt", 27_000, "kg"),
            new("Khóm Bến Lức Thạnh Hóa", 26_000, "trái"),
            new("Đậu Phộng Đức Hòa Loại 1", 58_000, "kg"),
            new("Thanh Long Sấy Dẻo Châu Thành", 125_000, "túi 300g"),
            new("Nước Cốt Chanh Mật Ong Bến Lức", 95_000, "chai 500ml"),
            new("Rau Cải Ngọt Hữu Cơ Cần Giuộc", 24_000, "bó"),
            new("Rau Xà Lách Thủy Canh Bến Lức", 35_000, "kg"),
            new("Cà Chua Beef Nhà Màng Đức Hòa", 52_000, "kg"),
            new("Ổi Lê Tân Trụ", 30_000, "kg"),
            new("Mít Ruột Đỏ Tân Thạnh", 55_000, "kg"),
            new("Lạp Xưởng Tươi Cần Đước OCOP", 215_000, "kg"),
            new("Hạt Sen Đồng Tháp Mười Mộc Hóa", 155_000, "kg"),
            new("Mật Ong Hoa Tràm Tân Hưng", 220_000, "chai 500ml"),
            new("Bột Rau Má Sấy Lạnh Tân An", 110_000, "hộp 200g"),
        ]),
        new(MekongProvince.SocTrang, "ST", "HTX Lúa Thơm Mỹ Xuyên & Đặc sản Sóc Trăng", "Huyện Mỹ Xuyên, Sóc Trăng",
        [
            new("Gạo ST25 Ông Cua Chính Hãng", 45_000, "kg"),
            new("Gạo ST25 Lúa Tôm Mỹ Xuyên", 48_000, "kg"),
            new("Gạo ST24 Thơm Dẻo Trần Đề", 39_000, "kg"),
            new("Gạo Lứt Tím Than Sóc Trăng", 46_000, "kg"),
            new("Hành Tím Vĩnh Châu Loại 1", 62_000, "kg"),
            new("Vú Sữa Tím Kế Sách", 65_000, "kg"),
            new("Vú Sữa Hoàng Kim Kế Sách", 95_000, "kg"),
            new("Bưởi Năm Roi Kế Sách", 56_000, "kg"),
            new("Sầu Riêng Ri6 Kế Sách", 138_000, "kg"),
            new("Nhãn Xuồng Vĩnh Châu", 68_000, "kg"),
            new("Mãng Cầu Gai Ngã Năm", 54_000, "kg"),
            new("Củ Cải Trắng Vĩnh Châu", 24_000, "kg"),
            new("Tỏi Tím Vĩnh Châu", 75_000, "kg"),
            new("Bánh Pía Sầu Riêng Trứng Muối OCOP", 88_000, "túi 480g"),
            new("Lạp Xưởng Mai Quế Lộ Vũng Thơm", 225_000, "kg"),
            new("Khô Trâu Thạnh Trị", 680_000, "kg"),
            new("Khô Cá Khoai Trần Đề", 450_000, "kg"),
            new("Bưởi Da Xanh Cù Lao Dung", 64_000, "kg"),
            new("Mía Tím Cù Lao Dung", 22_000, "cây"),
            new("Mật Ong Hoa Bần Cù Lao Dung", 250_000, "chai 500ml"),
        ]),
        new(MekongProvince.TienGiang, "TG", "HTX Trái Cây Đặc Sản Cái Bè", "Huyện Cái Bè, Tiền Giang",
        [
            new("Xoài Cát Hòa Lộc Cái Bè Loại 1", 92_000, "kg"),
            new("Vú Sữa Lò Rèn Vĩnh Kim", 74_000, "kg"),
            new("Sầu Riêng Ngũ Hiệp Cai Lậy", 148_000, "kg"),
            new("Sầu Riêng Chuồng Bò Cai Lậy", 155_000, "kg"),
            new("Thanh Long Ruột Đỏ Chợ Gạo", 44_000, "kg"),
            new("Sơ Ri Gò Công Ngọt Thanh", 42_000, "kg"),
            new("Bưởi Lông Cổ Cò Cái Bè", 62_000, "kg"),
            new("Cam Sành Cái Bè", 40_000, "kg"),
            new("Nhãn Nhị Quý Cai Lậy", 54_000, "kg"),
            new("Mít Thái Cai Lậy", 36_000, "kg"),
            new("Khóm Tân Phước Ngọt Dịu", 28_000, "trái"),
            new("Dưa Hấu Gò Công Tây", 26_000, "kg"),
            new("Gạo Nàng Hoa Gò Công", 36_000, "kg"),
            new("Gạo VD20 Gò Công Đông", 38_000, "kg"),
            new("Mắm Tôm Chà Gò Công OCOP", 165_000, "hũ 500g"),
            new("Hủ Tiếu Mỹ Tho Khô Loại Ngon", 62_000, "gói 500g"),
            new("Rau Má Tươi Gò Công", 28_000, "kg"),
            new("Sơ Ri Sấy Dẻo Gò Công", 110_000, "hộp 300g"),
            new("Ổi Ruby Cái Bè", 44_000, "kg"),
            new("Mật Ong Hoa Nhãn Cai Lậy", 205_000, "chai 500ml"),
        ]),
        new(MekongProvince.TraVinh, "TV", "HTX Dừa Sáp & Nông sản Cầu Kè", "Huyện Cầu Kè, Trà Vinh",
        [
            new("Dừa Sáp Cầu Kè Đặc Sản Loại 1", 210_000, "trái"),
            new("Dừa Sáp Sấy Khô Cầu Kè", 185_000, "hộp 200g"),
            new("Mật Hoa Dừa Tươi Sokfarm Tiểu Cần", 145_000, "chai 375ml"),
            new("Đường Hoa Dừa Hữu Cơ Trà Vinh", 125_000, "hũ 250g"),
            new("Cam Sành Cầu Kè", 38_000, "kg"),
            new("Bưởi Da Xanh Cầu Kè", 64_000, "kg"),
            new("Măng Cụt Cù Lao Tân Quy", 88_000, "kg"),
            new("Chôm Chôm Tân Quy", 48_000, "kg"),
            new("Sầu Riêng Ri6 Tân Quy", 142_000, "kg"),
            new("Gạo Hạt Ngọc Châu Thành", 36_000, "kg"),
            new("Gạo Lứt Tím Càng Long", 44_000, "kg"),
            new("Đậu Phộng Vỏ Tươi Cầu Ngang", 46_000, "kg"),
            new("Tôm Khô Vinh Kim Cầu Ngang", 710_000, "kg"),
            new("Bánh Tét Trà Cuôn Nhân Thập Cẩm", 115_000, "đòn"),
            new("Cốm Dẹp Trà Vinh Truyền Thống", 75_000, "kg"),
            new("Chả Hoa Năm Thụy Trà Vinh", 195_000, "đòn 500g"),
            new("Dưa Hấu Long Toàn Duyên Hải", 27_000, "kg"),
            new("Ớt Sừng Vàng Cầu Ngang", 52_000, "kg"),
            new("Rau Cải Xanh Hữu Cơ Châu Thành", 24_000, "bó"),
            new("Mắm Bò Hóc Trà Vinh OCOP", 115_000, "hũ 500g"),
        ]),
        new(MekongProvince.VinhLong, "VL", "HTX Bưởi Năm Roi Bình Minh & Cam Tam Bình", "TX. Bình Minh & H. Tam Bình, Vĩnh Long",
        [
            new("Bưởi Năm Roi Mỹ Hòa Bình Minh", 62_000, "kg"),
            new("Cam Sành Tam Bình Loại 1", 36_000, "kg"),
            new("Cam Xoàn Trà Ôn", 54_000, "kg"),
            new("Khoai Lang Tím Nhật Bình Tân", 38_000, "kg"),
            new("Khoai Lang Mật Bình Tân", 42_000, "kg"),
            new("Chôm Chôm Java Cù Lao An Bình", 46_000, "kg"),
            new("Chôm Chôm Đường Long Hồ", 54_000, "kg"),
            new("Nhãn Ido Long Hồ", 52_000, "kg"),
            new("Thanh Trà Ngọt Bình Minh", 85_000, "kg"),
            new("Sầu Riêng Ri6 Bình Hòa Phước", 144_000, "kg"),
            new("Măng Cụt Lục Sĩ Thành Trà Ôn", 86_000, "kg"),
            new("Mít Thái Mang Thít", 35_000, "kg"),
            new("Ổi Lê Vũng Liêm", 31_000, "kg"),
            new("Gạo Thơm Vũng Liêm", 33_000, "kg"),
            new("Khoai Lang Tím Sấy Giòn Bình Tân", 78_000, "túi 300g"),
            new("Bưởi Năm Roi Sấy Dẻo Bình Minh", 95_000, "hộp 300g"),
            new("Tàu Hũ Ky Mỹ Hòa Bình Minh", 145_000, "kg"),
            new("Xà Lách Xoong Thuận An Bình Minh", 38_000, "kg"),
            new("Nấm Rơm Sạch Trà Ôn", 92_000, "kg"),
            new("Mật Ong Hoa Nhãn An Bình", 198_000, "chai 500ml"),
        ]),
    ];
}
