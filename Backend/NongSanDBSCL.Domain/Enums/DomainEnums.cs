namespace NongSanDBSCL.Domain.Enums;

// Đánh số rõ ràng bắt đầu từ 1: Tránh giá trị mặc định 0 lọt qua validation và không lệch dữ liệu SQL Server khi thêm mục mới sau này.
public enum MekongProvince
{
    CanTho = 1,
    AnGiang = 2,
    BacLieu = 3,
    BenTre = 4,
    CaMau = 5,
    DongThap = 6,
    HauGiang = 7,
    KienGiang = 8,
    LongAn = 9,
    SocTrang = 10,
    TienGiang = 11,
    TraVinh = 12,
    VinhLong = 13
}

public enum CertificationType
{
    VietGAP = 1,
    GlobalGAP = 2,
    OCOP = 3,
    Organic = 4
}

public enum BatchStatus
{
    Draft = 1,
    Growing = 2,
    Sealed = 3,
    OnSale = 4,
    SoldOut = 5,
    Recalled = 6
}

public enum LogActivityType
{
    Planting = 1,
    Watering = 2,
    Fertilizing = 3,
    Pesticide = 4,
    Inspection = 5,
    Other = 6
}

public enum OrderStatus
{
    Pending = 1,
    Confirmed = 2,
    Shipping = 3,
    Completed = 4,
    Cancelled = 5
}

public enum ViolationReportStatus
{
    Open = 1,
    Resolved = 2,
    Dismissed = 3
}

public enum AccountStatus
{
    PendingApproval = 1,
    Active = 2,
    Suspended = 3
}

public enum UserRole
{
    Customer = 1,
    Cooperative = 2,
    Staff = 3,
    Admin = 4 // Guest không có tài khoản trong DB nên không cần enum
}

public enum ApprovalStatus 
{ 
    Pending = 1, 
    Approved = 2, 
    Rejected = 3 
}