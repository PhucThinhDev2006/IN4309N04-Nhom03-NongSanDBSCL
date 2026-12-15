# Website Kinh Doanh & Truy Xuất Nguồn Gốc Nông Sản Đạt Chuẩn Chứng Nhận ĐBSCL

Hệ thống thương mại điện tử kết hợp truy xuất nguồn gốc nông sản đạt chuẩn chứng nhận (**VietGAP, GlobalGAP, OCOP, Hữu cơ**) cho 13 tỉnh/thành vùng Đồng bằng sông Cửu Long (ĐBSCL), xây dựng theo kiến trúc **Clean Architecture** trên **.NET** và **Microsoft SQL Server**.

---

## 1. Kiến trúc & Công nghệ

```text
IN4309N04-Nhom03-NongSanDBSCL/
├── Backend/
│   ├── NongSanDBSCL.Domain/          # Entities, Enums (13 tỉnh ĐBSCL), Domain Invariants, Strategy Pricing, Interfaces
│   ├── NongSanDBSCL.Application/     # DTOs, Services (Auth, CoopCatalog, Traceability, Order, Operations), Query Interfaces
│   ├── NongSanDBSCL.Infrastructure/  # EF Core (SQL Server), Fluent API, Migrations + Trigger, Dapper Reports, Argon2id, JWT
│   ├── NongSanDBSCL.API/             # REST Controllers, RBAC 5 vai trò, ProblemDetails (RFC 7807), CORS, /healthz
│   └── NongSanDBSCL.Tests/           # 51 Tests (45 Unit + 6 Integration, 72.19% Line Coverage)
├── Frontend/                         # React 19 + TypeScript + Vite + Tailwind v4 + Motion (19 màn hình UI)
├── .github/workflows/ci.yml          # GitHub Actions CI (Build & Test Backend + Build Frontend)
├── docker-compose.yml                # Full-stack Docker Compose (SQL Server + ASP.NET API + Nginx Web)
└── .env.example                      # Mẫu biến môi trường
```

| Thành phần | Công nghệ áp dụng |
|---|---|
| **Backend** | ASP.NET Core Web API (`.NET 11`), Clean Architecture 4 lớp + `Tests` |
| **Database & ORM** | Microsoft SQL Server, Entity Framework Core (Code-First, Fluent API, Trigger) + **Dapper** |
| **Security** | JWT (Access Token + Refresh Token Rotation), **Argon2id** (Salt 16 byte, `FixedTimeEquals`), RBAC 5 vai trò, chống IDOR |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`uiarc`), Lucide, `qrcode.react` (19 màn hình) |
| **Testing & CI/CD** | xUnit, Moq, `WebApplicationFactory` (**51/51 tests pass**, **72.19% Line Coverage**), Docker Compose, GitHub Actions |

---

## 2. Ba nghiệp vụ lõi & Quy tắc bảo vệ dữ liệu

1. **Nhật ký canh tác & Truy xuất nguồn gốc lô hàng (`Traceability`)**
   * Chỉ cho phép thu hoạch khi đã qua thời gian cách ly thuốc (**PHI** = `MAX(AppliedAt + QuarantineDays)`).
   * Nhật ký canh tác đã chốt (`Sealed`) bị khóa bất biến ở **2 lớp** (Domain C# + SQL Server Trigger `TR_CultivationLogs_PreventModifyWhenSealed`).
   * Chỉ cho phép xóa lô khi còn trạng thái `Draft` và chưa phát sinh đơn hàng; lô đã chốt tự động phát hành mã tem QR tra cứu công khai `GET /api/trace/{batchCode}` (kèm cảnh báo nếu bị thu hồi `Recalled`).
2. **Đặt hàng thanh toán tiền mặt (COD) an toàn giao dịch**
   * Chống tạo 2 đơn hàng trùng lặp khi bấm mua 2 lần bằng header **`Idempotency-Key`** + Unique Index `(CustomerId, IdempotencyKey)`.
   * Chống âm tồn kho (`CHECK ([AvailableQuantity] >= 0)`) và xử lý tranh chấp đồng thời khi tồn kho còn 1 bằng SQL Server Atomic Conditional Update (`ExecuteUpdateAsync`) trong Transaction — người bấm đầu tiên nhận `201 Created`, người sau nhận `409 Conflict`.
   * Hoàn tồn kho nguyên tử khi khách hủy đơn `Pending`; tính cước vận chuyển (nội vùng ĐBSCL / ngoại tỉnh / freeship) và hoa hồng sàn bằng **Strategy Pattern**.
3. **Quản trị tài chính & Kiểm duyệt theo Phân tách trách nhiệm**
   * Báo cáo doanh thu tổng thể, doanh thu từng HTX theo sản phẩm, hoa hồng sàn và cước vận chuyển bằng **Dapper `QueryMultipleAsync`** (chỉ tính đơn `Completed`).
   * Nhân viên kiểm duyệt sản phẩm/chứng nhận còn hạn, xử lý báo cáo vi phạm, thu hồi khẩn cấp lô hàng và xem **Dashboard KPI kiểm duyệt cá nhân** (`GET /api/staff/kpi`).

---

## 3. Phân quyền 5 vai trò (RBAC)

| Vai trò | Phạm vi quyền hạn chính |
|---|---|
| **Khách vãng lai** | Xem/tìm kiếm/lọc nông sản ĐBSCL, xem đánh giá, tra cứu nguồn gốc lô hàng công khai qua mã QR. |
| **Người dùng** | Đăng ký, đăng nhập, quên/đặt lại mật khẩu, sửa hồ sơ; đặt hàng COD, xem/hủy đơn `Pending`, đánh giá đơn `Completed`, gửi báo cáo vi phạm HTX. |
| **Hợp tác xã (HTX)** | Đăng ký (chờ duyệt), sửa hồ sơ vùng trồng; thêm/sửa sản phẩm kèm chứng nhận; quản lý lô mùa vụ, ghi nhật ký, chốt thu hoạch & mở bán; xử lý giao đơn và xem doanh thu riêng của HTX. |
| **Nhân viên** | Tài khoản do Admin cấp; kiểm duyệt sản phẩm/chứng nhận; xử lý báo cáo vi phạm & thu hồi lô; xem KPI kiểm duyệt cá nhân; sửa hồ sơ cá nhân. |
| **Admin** | Độc quyền tạo tài khoản Nhân viên; thu hồi/cấp lại trạng thái tài khoản (Nhân viên, HTX, Người dùng); xem toàn bộ doanh thu/hoa hồng/cước vận chuyển; xem đơn hàng (**chỉ đọc — cấm tuyệt đối sửa đơn hàng của người mua**). |

---

## 4. Danh sách nhóm API chính

| Nhóm | Endpoints tiêu biểu | Quyền |
|---|---|---|
| **Xác thực & Hồ sơ** | `POST /api/auth/{register,login,refresh,logout,forgot-password,reset-password}`, `GET/PUT /api/profile`, `POST /api/profile/change-password` | Public / Auth |
| **Tỉnh ĐBSCL & HTX** | `GET /api/provinces`, `GET /api/cooperatives`, `PUT /api/cooperatives/me`, `POST/PUT /api/cooperatives/me/products` | Public / `CoopOnly` |
| **Kiểm duyệt** | `GET /api/moderation/products/pending`, `POST /api/moderation/products/{id}/{approve,reject}` | `StaffOnly` |
| **Lô hàng & QR** | `POST /api/batches`, `GET /api/batches/me`, `DELETE /api/batches/{id}`, `POST /api/batches/{id}/{logs,harvest,publish}`, `GET /api/trace/{batchCode}` | `CoopOnly` / Public |
| **Cửa hàng & Đơn COD** | `GET /api/products`, `GET /api/products/{id}`, `POST /api/orders`, `GET /api/orders/{me,coop,admin}`, `POST /api/orders/{id}/{cancel,confirm,ship,complete,reviews}` | Public / Role-scoped |
| **Vi phạm, KPI & Báo cáo** | `POST /api/violations`, `GET /api/violations/open`, `POST /api/violations/{id}/resolve`, `POST /api/batches/{id}/recall`, `GET /api/staff/kpi`, `GET /api/reports/{admin,coop}` | Role-scoped |
| **Quản trị Admin** | `POST /api/admin/staff`, `GET /api/admin/users`, `PUT /api/admin/users/{id}/status` | `AdminOnly` |

---

## 5. Hướng dẫn chạy nhanh (Quick Start)

### Yêu cầu môi trường
* .NET SDK (10/11), Microsoft SQL Server (hoặc Docker Desktop), Node.js 22+.

### Chạy Backend & Khởi tạo CSDL
```powershell
# 1. Sao chép biến môi trường (tùy chỉnh nếu dùng Docker SQL Server cổng 1434)
Copy-Item .env.example .env

# 2. Cập nhật Migration & Trigger xuống SQL Server
dotnet ef database update --project Backend/NongSanDBSCL.Infrastructure --startup-project Backend/NongSanDBSCL.API

# 3. Chạy toàn bộ 51 Tests (45 Unit + 6 Integration) & đo Code Coverage
dotnet test Backend
dotnet test Backend/NongSanDBSCL.Tests --settings Backend/coverlet.runsettings --collect:"XPlat Code Coverage"

# 4. Khởi chạy Web API (tự động nạp 4 tài khoản mẫu + 260 đặc sản 13 tỉnh ĐBSCL)
dotnet run --project Backend/NongSanDBSCL.API
```

### Hoặc chạy toàn bộ hệ thống bằng 1 lệnh Docker Compose
```powershell
docker compose up --build
```
* Web Frontend: `http://localhost:5173` · Web API: `http://localhost:5266` · Health: `http://localhost:5266/healthz`

### Tài khoản mẫu (`DataSeeder` — mật khẩu chung: `Dbscl@123`)
* **Admin:** `admin@dbscl.vn`
* **Nhân viên:** `staff@dbscl.vn`
* **Hợp tác xã (Đồng Tháp):** `htx.caolanh@dbscl.vn`
* **Người dùng:** `khach@dbscl.vn`

### Chạy Frontend
```powershell
cd Frontend
npm install
npm run dev
```

---

## 6. Quy trình Git & Kiểm thử
* Không commit trực tiếp lên `main`; mỗi giai đoạn phát triển trên một nhánh riêng (`chore/...`, `feat/...`, `test/...`).
* Commit tuân thủ **Conventional Commits** (`type(scope): subject`).
* Mọi Pull Request đều có mô tả đầy đủ `What / Why / How to test` và chỉ merge khi **GitHub Actions CI** xanh cả 2 job `Backend` và `Frontend`.
