# Website Kinh Doanh & Truy Xuất Nguồn Gốc Nông Sản Đạt Chuẩn Chứng Nhận ĐBSCL

## Công nghệ sử dụng
- **Backend:** ASP.NET Core (.NET 10), Clean Architecture (Domain, Application, Infrastructure, API, Tests)
- **Database:** Microsoft SQL Server (EF Core + Dapper)
- **Security:** JWT (Access + Refresh Token), Argon2id, RBAC 5 vai trò
- **Testing & DevOps:** xUnit, Moq, Docker, GitHub Actions

## 3 Nghiệp vụ lõi
1. Nhật ký canh tác & truy xuất nguồn gốc lô hàng (chặn thu hoạch chưa qua thời gian cách ly thuốc, khóa bất biến nhật ký, tem QR công khai).
2. Đặt hàng thanh toán tiền mặt (COD), chống âm tồn kho, chống trùng đơn (`Idempotency-Key`) và xử lý tranh chấp tồn kho cuối cùng.
3. Quản trị tài chính (doanh thu tổng, doanh thu từng HTX theo sản phẩm, hoa hồng, cước vận chuyển) & kiểm duyệt chứng nhận / xử lý vi phạm.