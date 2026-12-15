using Moq;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Interfaces;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.Tests.Application;

public sealed class OperationsAndAdminTests
{
    private readonly Mock<IViolationReportRepository> _reports = new();
    private readonly Mock<ICooperativeRepository> _coops = new();
    private readonly Mock<IHarvestBatchRepository> _batches = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IPasswordHasher> _hasher = new();
    private readonly Mock<IJwtTokenService> _jwt = new();
    private readonly Mock<IUnitOfWork> _uow = new();

    private OperationsService CreateOps() => new(_reports.Object, _coops.Object, _batches.Object, _uow.Object);
    private AuthService CreateAuth() => new(_users.Object, _uow.Object, _hasher.Object, _jwt.Object);

    [Fact]
    public async Task ResolveViolation_WithRecallBatch_ResolvesAndRecallsBatch()
    {
        var staffId = Guid.NewGuid();
        var batch = HarvestBatch.Create(Guid.NewGuid(), "XOAI-99", "He2026", 30);
        batch.SealAndHarvest(new DateOnly(2026, 5, 1));
        batch.PublishForSale();

        var report = ViolationReport.Create(Guid.NewGuid(), Guid.NewGuid(), batch.Id, "Nghi giả mạo VietGAP");
        _reports.Setup(r => r.GetByIdAsync(report.Id, default)).ReturnsAsync(report);
        _batches.Setup(b => b.GetByIdAsync(batch.Id, default)).ReturnsAsync(batch);

        await CreateOps().ResolveViolationAsync(staffId, report.Id, new ResolveViolationRequest("Xác nhận sai phạm", Dismissed: false, RecallBatch: true));

        Assert.Equal(ViolationReportStatus.Resolved, report.Status);
        Assert.Equal(staffId, report.HandledByStaffId);
        Assert.Equal(BatchStatus.Recalled, batch.Status);
        Assert.Equal("Xác nhận sai phạm", batch.RecallReason);
    }

    [Fact]
    public async Task ResolveViolation_Dismissed_DoesNotRecallBatch()
    {
        var batch = HarvestBatch.Create(Guid.NewGuid(), "XOAI-88", "He2026", 30);
        batch.SealAndHarvest(new DateOnly(2026, 5, 1));
        batch.PublishForSale();

        var report = ViolationReport.Create(Guid.NewGuid(), Guid.NewGuid(), batch.Id, "Báo cáo nhầm");
        _reports.Setup(r => r.GetByIdAsync(report.Id, default)).ReturnsAsync(report);

        await CreateOps().ResolveViolationAsync(Guid.NewGuid(), report.Id, new ResolveViolationRequest("Không có sai phạm", Dismissed: true, RecallBatch: true));

        Assert.Equal(ViolationReportStatus.Dismissed, report.Status);
        Assert.Equal(BatchStatus.OnSale, batch.Status); // Không bị thu hồi khi đã bác bỏ
    }

    [Fact]
    public async Task CreateStaffAccount_ValidRequest_CreatesActiveStaff()
    {
        _hasher.Setup(h => h.Hash("Staff@123")).Returns("HASH_STAFF");
        User? saved = null;
        _users.Setup(u => u.AddAsync(It.IsAny<User>(), default)).Callback<User, CancellationToken>((u, _) => saved = u);

        var id = await CreateAuth().CreateStaffAccountAsync(new CreateStaffRequest("nv1@dbscl.vn", "Staff@123", "Nhân viên 1", "0909"));

        Assert.NotNull(saved);
        Assert.Equal(id, saved!.Id);
        Assert.Equal(UserRole.Staff, saved.Role);
        Assert.Equal(AccountStatus.Active, saved.Status);
    }

    [Fact]
    public async Task SetAccountStatus_SuspendStaff_SetsSuspendedAndRevokesRefreshToken()
    {
        var adminId = Guid.NewGuid();
        var staff = User.Create("nv@dbscl.vn", "H", "NV", "0909", UserRole.Staff);
        staff.SetRefreshToken("HASH:session", DateTime.UtcNow.AddDays(5));
        _users.Setup(u => u.GetByIdAsync(staff.Id, default)).ReturnsAsync(staff);

        await CreateAuth().SetAccountStatusAsync(adminId, staff.Id, new SetAccountStatusRequest(AccountStatus.Suspended));

        Assert.Equal(AccountStatus.Suspended, staff.Status);
        Assert.Null(staff.RefreshTokenHash); // Phiên cũ lập tức bị thu hồi
    }

    [Fact]
    public async Task SetAccountStatus_SelfOrAnotherAdmin_ThrowsDomainException()
    {
        var adminId = Guid.NewGuid();
        var otherAdmin = User.Create("admin2@dbscl.vn", "H", "Admin 2", "0900", UserRole.Admin);
        _users.Setup(u => u.GetByIdAsync(otherAdmin.Id, default)).ReturnsAsync(otherAdmin);

        var svc = CreateAuth();
        await Assert.ThrowsAsync<DomainException>(() => svc.SetAccountStatusAsync(adminId, adminId, new SetAccountStatusRequest(AccountStatus.Suspended)));
        await Assert.ThrowsAsync<DomainException>(() => svc.SetAccountStatusAsync(adminId, otherAdmin.Id, new SetAccountStatusRequest(AccountStatus.Suspended)));
    }
}