using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Interfaces;
using NongSanDBSCL.Infrastructure.Data;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Infrastructure.Repositories;

public class EfRepository<T>(AppDbContext db) : IRepository<T> where T : class
{
    protected readonly AppDbContext Db = db;

    public Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        Db.Set<T>().FindAsync([id], ct).AsTask();

    public Task AddAsync(T entity, CancellationToken ct = default) =>
        Db.Set<T>().AddAsync(entity, ct).AsTask();

    public void Update(T entity) => Db.Set<T>().Update(entity);
    public void Remove(T entity) => Db.Set<T>().Remove(entity);
}

public sealed class UserRepository(AppDbContext db) : EfRepository<User>(db), IUserRepository
{
    public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        var normalized = email.Trim().ToLowerInvariant();
        return Db.Users.FirstOrDefaultAsync(u => u.Email == normalized, ct);
    }

    public async Task<IReadOnlyList<User>> ListAsync(UserRole? role, AccountStatus? status, CancellationToken ct = default)
    {
        var q = Db.Users.AsNoTracking();
        if (role.HasValue) q = q.Where(u => u.Role == role.Value);
        if (status.HasValue) q = q.Where(u => u.Status == status.Value);
        return await q.OrderByDescending(u => u.CreatedAt).ToListAsync(ct);
    }
}

public sealed class HarvestBatchRepository(AppDbContext db) : EfRepository<HarvestBatch>(db), IHarvestBatchRepository
{
    public Task<HarvestBatch?> GetWithLogsAsync(Guid id, CancellationToken ct = default) =>
        Db.HarvestBatches.Include(b => b.Logs).FirstOrDefaultAsync(b => b.Id == id, ct);

    public Task<HarvestBatch?> GetByCodeWithLogsAsync(string batchCode, CancellationToken ct = default)
    {
        var code = batchCode.Trim().ToUpperInvariant();
        return Db.HarvestBatches.AsNoTracking().Include(b => b.Logs).FirstOrDefaultAsync(b => b.BatchCode == code, ct);
    }

    public Task<bool> HasOrdersAsync(Guid batchId, CancellationToken ct = default) =>
        Db.OrderItems.AnyAsync(i => i.BatchId == batchId, ct);
    public async Task<IReadOnlyList<HarvestBatch>> GetByCooperativeAsync(Guid cooperativeId, CancellationToken ct = default) =>
    await (from b in Db.HarvestBatches.AsNoTracking().Include(x => x.Logs)
        join p in Db.Products.AsNoTracking() on b.ProductId equals p.Id
        where p.CooperativeId == cooperativeId
        orderby b.BatchCode
        select b).ToListAsync(ct);
    
     // Câu UPDATE nguyên tử trên SQL Server: khóa cấp dòng, chỉ trừ khi Status=OnSale và đủ tồn kho
    public async Task<bool> TryDeductStockAtomicAsync(Guid batchId, int quantity, CancellationToken ct = default)
    {
        var affected = await Db.HarvestBatches
            .Where(b => b.Id == batchId && b.Status == BatchStatus.OnSale && b.AvailableQuantity >= quantity)
            .ExecuteUpdateAsync(s => s
                .SetProperty(b => b.AvailableQuantity, b => b.AvailableQuantity - quantity)
                .SetProperty(b => b.Status, b => b.AvailableQuantity - quantity == 0 ? BatchStatus.SoldOut : BatchStatus.OnSale),
                ct);
        return affected == 1;
    }

        public Task RestoreStockAtomicAsync(Guid batchId, int quantity, CancellationToken ct = default) =>
        Db.HarvestBatches
            .Where(b => b.Id == batchId && b.Status != BatchStatus.Recalled)
            .ExecuteUpdateAsync(s => s
                .SetProperty(b => b.AvailableQuantity, b => b.AvailableQuantity + quantity)
                .SetProperty(b => b.Status, b => b.Status == BatchStatus.SoldOut ? BatchStatus.OnSale : b.Status),
                ct);
}

public sealed class OrderRepository(AppDbContext db) : EfRepository<Order>(db), IOrderRepository
{
    public Task<Order?> GetByIdempotencyKeyAsync(Guid customerId, string idempotencyKey, CancellationToken ct = default) =>
        Db.Orders.Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.CustomerId == customerId && o.IdempotencyKey == idempotencyKey, ct);

    public Task<Order?> GetWithItemsAsync(Guid id, CancellationToken ct = default) =>
        Db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id, ct);
    
    public async Task<IReadOnlyList<Order>> GetByCustomerAsync(Guid customerId, OrderStatus? status, CancellationToken ct = default)
    {
        var q = Db.Orders.AsNoTracking().Include(o => o.Items).Where(o => o.CustomerId == customerId);
        if (status.HasValue) q = q.Where(o => o.Status == status.Value);
        return await q.OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Order>> GetByCooperativeAsync(Guid cooperativeId, OrderStatus? status, CancellationToken ct = default)
    {
        var coopProductIds = Db.Products.Where(p => p.CooperativeId == cooperativeId).Select(p => p.Id);
        var q = Db.Orders.AsNoTracking().Include(o => o.Items)
            .Where(o => o.Items.Any(i => coopProductIds.Contains(i.ProductId)));
        if (status.HasValue) q = q.Where(o => o.Status == status.Value);
        return await q.OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Order>> GetAllReadOnlyAsync(OrderStatus? status, CancellationToken ct = default)
    {
        var q = Db.Orders.AsNoTracking().Include(o => o.Items).AsQueryable();
        if (status.HasValue) q = q.Where(o => o.Status == status.Value);
        return await q.OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
    }

    public Task<bool> BelongsToCooperativeAsync(Guid orderId, Guid cooperativeId, CancellationToken ct = default) =>
        Db.Orders.Where(o => o.Id == orderId)
            .AnyAsync(o => o.Items.Any(i => Db.Products.Any(p => p.Id == i.ProductId && p.CooperativeId == cooperativeId)), ct);
}

public sealed class EfUnitOfWork(AppDbContext db) : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);

    public async Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            await action(ct);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });
    }
}

public sealed class CooperativeRepository(AppDbContext db) : EfRepository<Cooperative>(db), ICooperativeRepository
{
    public async Task<IReadOnlyList<Cooperative>> GetByProvinceAsync(MekongProvince? province, CancellationToken ct = default)
    {
        var query = Db.Cooperatives.AsNoTracking();
        if (province.HasValue)
        {
            query = query.Where(c => c.Province == province.Value);
        }
        return await query.OrderBy(c => c.Name).ToListAsync(ct);
    }

    public Task<Cooperative?> GetByOwnerAsync(Guid ownerUserId, CancellationToken ct = default) =>
        Db.Cooperatives.FirstOrDefaultAsync(c => c.OwnerUserId == ownerUserId, ct);
}

public sealed class ProductModerationRepository(AppDbContext db) : EfRepository<Product>(db), IProductModerationRepository
{
    public async Task<IReadOnlyList<Product>> GetPendingAsync(CancellationToken ct = default) =>
        await Db.Products.AsNoTracking()
            .Where(p => p.ApprovalStatus == ApprovalStatus.Pending)
            .OrderBy(p => p.Name)
            .ToListAsync(ct);

    public Task<Certification?> GetLatestCertAsync(Guid productId, CancellationToken ct = default) =>
        Db.Certifications.AsNoTracking()
            .Where(c => c.ProductId == productId)
            .OrderByDescending(c => c.ExpiresAt)
            .FirstOrDefaultAsync(ct);
}

public sealed class ReviewRepository(AppDbContext db) : EfRepository<Review>(db), IReviewRepository
{
    public Task<bool> ExistsAsync(Guid orderId, Guid productId, CancellationToken ct = default) =>
        Db.Reviews.AnyAsync(r => r.OrderId == orderId && r.ProductId == productId, ct);

    public async Task<IReadOnlyList<Review>> GetByProductAsync(Guid productId, CancellationToken ct = default) =>
        await Db.Reviews.AsNoTracking()
            .Where(r => r.ProductId == productId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(ct);
}

public sealed class ViolationReportRepository(AppDbContext db) : EfRepository<ViolationReport>(db), IViolationReportRepository
{
    public async Task<IReadOnlyList<ViolationReport>> GetOpenAsync(CancellationToken ct = default) =>
        await Db.ViolationReports.AsNoTracking()
            .Where(v => v.Status == ViolationReportStatus.Open)
            .OrderByDescending(v => v.CreatedAt)
            .ToListAsync(ct);
}