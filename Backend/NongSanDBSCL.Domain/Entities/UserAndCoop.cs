using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;

namespace NongSanDBSCL.Domain.Entities;

public sealed class User
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string Email { get; private set; } = "";
    public string PasswordHash { get; private set; } = "";
    public string FullName { get; private set; } = "";
    public string Phone { get; private set; } = "";
    public UserRole Role { get; private set; }
    public AccountStatus Status { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

        public string? RefreshTokenHash { get; private set; }
    public DateTime? RefreshTokenExpiresAt { get; private set; }
    public string? ResetTokenHash { get; private set; }
    public DateTime? ResetTokenExpiresAt { get; private set; }

    private User() { } // EF Core

    public static User Create(string email, string passwordHash, string fullName, string phone, UserRole role)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            throw new DomainException("Email không được để trống.");
        }
        if (string.IsNullOrWhiteSpace(passwordHash))
        {
            throw new DomainException("Mật khẩu không hợp lệ.");
        }
        return new User
        {
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            FullName = fullName.Trim(),
            Phone = phone.Trim(),
            Role = role,
            Status = role == UserRole.Cooperative ? AccountStatus.PendingApproval : AccountStatus.Active
        };
    }

    public void UpdateProfile(string fullName, string phone) 
    { 
        FullName = fullName.Trim(); 
        Phone = phone.Trim(); 
    }
    public void ChangePassword(string newHash) => PasswordHash = newHash;
    public void SetStatus(AccountStatus status) => Status = status;

    public void SetRefreshToken(string hash, DateTime expiresAt) 
    { 
        RefreshTokenHash = hash; 
        RefreshTokenExpiresAt = expiresAt; 
    }
    public void RevokeRefreshToken() 
    {
        RefreshTokenHash = null; 
        RefreshTokenExpiresAt = null; 
    }
    public void SetResetToken(string hash, DateTime expiresAt) 
    { 
        ResetTokenHash = hash; 
        ResetTokenExpiresAt = expiresAt; 
    }
    public void ClearResetToken() 
    { 
        ResetTokenHash = null; 
        ResetTokenExpiresAt = null; 
    }
}

public sealed class Cooperative
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid OwnerUserId { get; private set; }
    public string Name { get; private set; } = "";
    public MekongProvince Province { get; private set; }
    public string Address { get; private set; } = "";

    private Cooperative() { }

    public static Cooperative Create(Guid ownerUserId, string name, MekongProvince province, string address)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Tên hợp tác xã không được để trống.");
        }
        if (!Enum.IsDefined(province))
        {
            throw new DomainException("Tỉnh/TP ĐBSCL không hợp lệ.");
        }
        return new Cooperative 
        { 
            OwnerUserId = ownerUserId, 
            Name = name.Trim(), 
            Province = province, 
            Address = address.Trim() 
        };
    }

    public void UpdateInfo(string name, MekongProvince province, string address)
    {
        Name = name.Trim(); 
        Province = province; 
        Address = address.Trim();
    }
}

public sealed class Product
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid CooperativeId { get; private set; }
    public string Name { get; private set; } = "";
    public decimal UnitPrice { get; private set; }
    public string Unit { get; private set; } = "kg";
    public ApprovalStatus ApprovalStatus { get; private set; } = ApprovalStatus.Pending;
    public Guid? ApprovedByStaffId { get; private set; }
    public string? RejectReason { get; private set; }

    private Product() { }

    public static Product Create(Guid cooperativeId, string name, decimal unitPrice, string unit = "kg")
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Tên sản phẩm không được để trống.");
        }
        if (unitPrice <= 0)
        {
            throw new DomainException("Đơn giá phải lớn hơn 0.");
        }
        return new Product 
        { 
            CooperativeId = cooperativeId, 
            Name = name.Trim(), 
            UnitPrice = unitPrice, 
            Unit = unit.Trim() 
        };
    }
    public void UpdateInfo(string name, decimal unitPrice, string unit)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Tên sản phẩm không được để trống.");
        }
        if (unitPrice <= 0)
        {
            throw new DomainException("Đơn giá phải lớn hơn 0.");
        }
        Name = name.Trim();
        UnitPrice = unitPrice;
        Unit = unit.Trim();
        ApprovalStatus = ApprovalStatus.Pending; // Sửa phải chờ duyệt
    }
    public void Approve(Guid staffId) { ApprovalStatus = ApprovalStatus.Approved; ApprovedByStaffId = staffId; RejectReason = null; }
    public void Reject(Guid staffId, string reason)
    {
        if (string.IsNullOrWhiteSpace(reason)) 
        {
            throw new DomainException("Phải nhập lý do từ chối.");
        }
        ApprovalStatus = ApprovalStatus.Rejected; 
        ApprovedByStaffId = staffId; 
        RejectReason = reason.Trim();
    }
}

public sealed class Certification
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid ProductId { get; private set; }
    public CertificationType Type { get; private set; }
    public string CertificateNumber { get; private set; } = "";
    public DateOnly ExpiresAt { get; private set; }
    public string DocumentUrl { get; private set; } = "";

    private Certification() { }

    public static Certification Create(Guid productId, CertificationType type, string number, DateOnly expiresAt, string docUrl)
    {
        if (!Enum.IsDefined(type))
        {
            throw new DomainException("Loại chứng nhận không hợp lệ.");
        }
        if (string.IsNullOrWhiteSpace(number))
        {
            throw new DomainException("Số chứng nhận không được để trống.");
        }
        return new Certification 
        { 
            ProductId = productId, 
            Type = type, 
            CertificateNumber = number.Trim(), 
            ExpiresAt = expiresAt, 
            DocumentUrl = docUrl.Trim() 
        };
    }

    public bool IsValidOn(DateOnly date) => date <= ExpiresAt;
}