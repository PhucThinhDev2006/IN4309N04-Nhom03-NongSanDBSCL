namespace NongSanDBSCL.Application.DTOs;

public sealed record PlaceOrderItemRequest(Guid BatchId, int Quantity);

public sealed record PlaceOrderRequest(
    string ShippingAddress,
    bool IsWithinMekongDelta,
    IReadOnlyList<PlaceOrderItemRequest> Items);

public sealed record OrderItemResponse(Guid BatchId, Guid ProductId, int Quantity, decimal UnitPrice);

public sealed record OrderResponse(
    Guid OrderId,
    string Status,
    string ShippingAddress,
    decimal Subtotal,
    decimal ShippingFee,
    decimal CommissionFee,
    decimal TotalAmount,
    DateTime CreatedAt,
    IReadOnlyList<OrderItemResponse> Items);

public sealed record CreateReviewRequest(Guid ProductId, int Rating, string Comment);
public sealed record ReviewResponse(Guid Id, Guid ProductId, Guid CustomerId, int Rating, string Comment, DateTime CreatedAt);