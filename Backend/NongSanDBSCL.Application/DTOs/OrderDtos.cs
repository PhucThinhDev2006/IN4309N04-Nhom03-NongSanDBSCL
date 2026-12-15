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