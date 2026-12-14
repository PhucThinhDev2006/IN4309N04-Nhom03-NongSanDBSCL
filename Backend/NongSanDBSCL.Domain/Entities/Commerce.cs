using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;

namespace NongSanDBSCL.Domain.Entities;

public sealed class Order
{
    private readonly List<OrderItem> _items = [];

    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid CustomerId { get; private set; }
    public string IdempotencyKey { get; private set; } = ""; // Chống tạo 2 đơn trùng lặp
    public string ShippingAddress { get; private set; } = "";
    public decimal Subtotal { get; private set; }
    public decimal ShippingFee { get; private set; }
    public decimal CommissionFee { get; private set; }
    public decimal TotalAmount => Subtotal + ShippingFee;
    public decimal CooperativeNetRevenue => Subtotal - CommissionFee;
    public OrderStatus Status { get; private set; } = OrderStatus.Pending;
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public IReadOnlyCollection<OrderItem> Items => _items.AsReadOnly();

    private Order() { }

    public static Order Create(Guid customerId, string idempotencyKey, string shippingAddress, decimal shippingFee, decimal commissionFee, IEnumerable<OrderItem> items)
    {
        var itemList = items.ToList();
        if (itemList.Count == 0) 
        {
            throw new DomainException("Đơn hàng phải có ít nhất 1 sản phẩm.");
        }
        if (string.IsNullOrWhiteSpace(idempotencyKey))
        {
            throw new DomainException("Thiếu IdempotencyKey.");
        }
        if (shippingFee < 0 || commissionFee < 0)
        {
            throw new DomainException("Phí vận chuyển và hoa hồng không được âm.");
        }
        var order = new Order
        {
            CustomerId = customerId,
            IdempotencyKey = idempotencyKey.Trim(),
            ShippingAddress = shippingAddress.Trim(),
            Subtotal = itemList.Sum(i => i.UnitPrice * i.Quantity),
            ShippingFee = shippingFee,
            CommissionFee = commissionFee
        };
        order._items.AddRange(itemList);
        return order;
    }

    public void Confirm() 
    { 
        if (Status != OrderStatus.Pending)
        {
            throw new DomainException("Chỉ xác nhận đơn đang chờ.");
        } 
        Status = OrderStatus.Confirmed; 
    }
    public void StartShipping() 
    { 
        if (Status != OrderStatus.Confirmed)
        {
            throw new DomainException("Chỉ giao đơn đã xác nhận."); 
        }
        Status = OrderStatus.Shipping; 
    }
    public void Complete() 
    { 
        if (Status != OrderStatus.Shipping)
        {
            throw new DomainException("Chỉ hoàn tất đơn đang giao."); 
        }
        Status = OrderStatus.Completed;
    }
    public void Cancel() 
    { 
        if (Status != OrderStatus.Pending)
        {
            throw new DomainException("Chỉ hủy đơn khi còn ở trạng thái Chờ xác nhận."); 
        }
        Status = OrderStatus.Cancelled; 
    }
}

public sealed class OrderItem
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid BatchId { get; private set; }
    public Guid ProductId { get; private set; }
    public int Quantity { get; private set; }
    public decimal UnitPrice { get; private set; }

    private OrderItem() { }

    public static OrderItem Create(Guid batchId, Guid productId, int quantity, decimal unitPrice)
    {
        if (quantity <= 0 || unitPrice <= 0) 
        {
            throw new DomainException("Số lượng và đơn giá phải lớn hơn 0.");
        }
        return new OrderItem 
        { 
            BatchId = batchId, 
            ProductId = productId, 
            Quantity = quantity, 
            UnitPrice = unitPrice 
        };
    }
}

public sealed class Review
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid OrderId { get; private set; }
    public Guid ProductId { get; private set; }
    public Guid CustomerId { get; private set; }
    public int Rating { get; private set; }
    public string Comment { get; private set; } = "";
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private Review() { }

    public static Review Create(Guid orderId, Guid productId, Guid customerId, int rating, string comment, OrderStatus orderStatus)
    {
        if (orderStatus != OrderStatus.Completed)
        {
            throw new DomainException("Chỉ được đánh giá khi đơn hàng đã hoàn tất.");
        }
        if (rating is < 1 or > 5)
        {
            throw new DomainException("Số sao đánh giá phải từ 1 đến 5.");
        }
        return new Review 
        { 
            OrderId = orderId, 
            ProductId = productId, 
            CustomerId = customerId, 
            Rating = rating, 
            Comment = comment.Trim() 
        };
    }
}

public sealed class ViolationReport
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid ReporterUserId { get; private set; }
    public Guid CooperativeId { get; private set; }
    public Guid? BatchId { get; private set; }
    public string Reason { get; private set; } = "";
    public ViolationReportStatus Status { get; private set; } = ViolationReportStatus.Open;
    public Guid? HandledByStaffId { get; private set; }
    public string? ResolutionNote { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private ViolationReport() { }

    public static ViolationReport Create(Guid reporterUserId, Guid cooperativeId, Guid? batchId, string reason)
    {
        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new DomainException("Phải nhập nội dung báo cáo vi phạm.");
        }
        return new ViolationReport 
        { 
            ReporterUserId = reporterUserId, 
            CooperativeId = cooperativeId, 
            BatchId = batchId, 
            Reason = reason.Trim() 
        };
    }

    public void Resolve(Guid staffId, string note, bool dismissed = false)
    {
        if (Status != ViolationReportStatus.Open)
        {
            throw new DomainException("Báo cáo này đã được xử lý.");
        }
        Status = dismissed ? ViolationReportStatus.Dismissed : ViolationReportStatus.Resolved;
        HandledByStaffId = staffId;
        ResolutionNote = note.Trim();
    }
}