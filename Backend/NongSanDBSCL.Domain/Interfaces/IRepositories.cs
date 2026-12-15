using NongSanDBSCL.Domain.Entities;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.Domain.Interfaces;

public interface ICooperativeRepository : IRepository<Cooperative>
{
    Task<IReadOnlyList<Cooperative>> GetByProvinceAsync(MekongProvince? province, CancellationToken ct = default);
    Task<Cooperative?> GetByOwnerAsync(Guid ownerUserId, CancellationToken ct = default);
}

public interface IRepository<T> where T : class
{
    Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(T entity, CancellationToken ct = default);
    void Update(T entity);
    void Remove(T entity);
}

public interface IUserRepository : IRepository<User>
{
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<IReadOnlyList<User>> ListAsync(UserRole? role, AccountStatus? status, CancellationToken ct = default);
}

public interface IHarvestBatchRepository : IRepository<HarvestBatch>
{
    Task<HarvestBatch?> GetWithLogsAsync(Guid id, CancellationToken ct = default);
    Task<HarvestBatch?> GetByCodeWithLogsAsync(string batchCode, CancellationToken ct = default);
    Task<bool> HasOrdersAsync(Guid batchId, CancellationToken ct = default);
    Task<IReadOnlyList<HarvestBatch>> GetByCooperativeAsync(Guid cooperativeId, CancellationToken ct = default);
    Task<bool> TryDeductStockAtomicAsync(Guid batchId, int quantity, CancellationToken ct = default);
    Task RestoreStockAtomicAsync(Guid batchId, int quantity, CancellationToken ct = default);
}

public interface IOrderRepository : IRepository<Order>
{
    Task<Order?> GetByIdempotencyKeyAsync(Guid customerId, string idempotencyKey, CancellationToken ct = default);
    Task<Order?> GetWithItemsAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<Order>> GetByCustomerAsync(Guid customerId, OrderStatus? status, CancellationToken ct = default);
    Task<IReadOnlyList<Order>> GetByCooperativeAsync(Guid cooperativeId, OrderStatus? status, CancellationToken ct = default);
    Task<IReadOnlyList<Order>> GetAllReadOnlyAsync(OrderStatus? status, CancellationToken ct = default);
    Task<bool> BelongsToCooperativeAsync(Guid orderId, Guid cooperativeId, CancellationToken ct = default);
}

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default);
}

public interface IProductModerationRepository : IRepository<Product>
{
    Task<IReadOnlyList<Product>> GetPendingAsync(CancellationToken ct = default);
    Task<Certification?> GetLatestCertAsync(Guid productId, CancellationToken ct = default);
}

public interface IReviewRepository : IRepository<Review>
{
    Task<bool> ExistsAsync(Guid orderId, Guid productId, CancellationToken ct = default);
    Task<IReadOnlyList<Review>> GetByProductAsync(Guid productId, CancellationToken ct = default);
}

public interface IViolationReportRepository : IRepository<ViolationReport>
{
    Task<IReadOnlyList<ViolationReport>> GetOpenAsync(CancellationToken ct = default);
}