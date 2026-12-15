using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;
using NongSanDBSCL.Domain.Enums;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class OrdersController(OrderService orders) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    [Authorize(Policy = AuthPolicies.CustomerOnly)]
    public async Task<ActionResult<OrderResponse>> PlaceOrder(
        [FromHeader(Name = "Idempotency-Key")] string idempotencyKey,
        [FromBody] PlaceOrderRequest req,
        CancellationToken ct)
    {
        var (order, isDuplicate) = await orders.PlaceOrderAsync(CurrentUserId, idempotencyKey, req, ct);
        return isDuplicate ? Ok(order) : Created("", order);
    }

    [HttpGet("me")]
    [Authorize(Policy = AuthPolicies.CustomerOnly)]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> GetMyOrders([FromQuery] OrderStatus? status, CancellationToken ct)
        => Ok(await orders.GetMyOrdersAsync(CurrentUserId, status, ct));

    [HttpPost("{orderId:guid}/cancel")]
    [Authorize(Policy = AuthPolicies.CustomerOnly)]
    public async Task<IActionResult> Cancel(Guid orderId, CancellationToken ct)
    {
        await orders.CancelMyOrderAsync(CurrentUserId, orderId, ct);
        return NoContent();
    }

    [HttpGet("coop")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> GetCoopOrders([FromQuery] OrderStatus? status, CancellationToken ct)
        => Ok(await orders.GetCoopOrdersAsync(CurrentUserId, status, ct));

    [HttpPost("{orderId:guid}/confirm")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<IActionResult> Confirm(Guid orderId, CancellationToken ct)
    {
        await orders.AdvanceOrderStatusAsync(CurrentUserId, orderId, OrderStatus.Confirmed, ct);
        return NoContent();
    }

    [HttpPost("{orderId:guid}/ship")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<IActionResult> Ship(Guid orderId, CancellationToken ct)
    {
        await orders.AdvanceOrderStatusAsync(CurrentUserId, orderId, OrderStatus.Shipping, ct);
        return NoContent();
    }

    [HttpPost("{orderId:guid}/complete")]
    [Authorize(Policy = AuthPolicies.CoopOnly)]
    public async Task<IActionResult> Complete(Guid orderId, CancellationToken ct)
    {
        await orders.AdvanceOrderStatusAsync(CurrentUserId, orderId, OrderStatus.Completed, ct);
        return NoContent();
    }

    // Luật cứng: Admin chỉ có duy nhất quyền đọc (GET), tuyệt đối không có quyền sửa/hủy đơn của người mua
    [HttpGet("admin")]
    [Authorize(Policy = AuthPolicies.AdminOnly)]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> GetAllForAdmin([FromQuery] OrderStatus? status, CancellationToken ct)
        => Ok(await orders.GetAllOrdersForAdminAsync(status, ct));
    
    [HttpPost("{orderId:guid}/reviews")]
    [Authorize(Policy = AuthPolicies.CustomerOnly)]
    public async Task<IActionResult> CreateReview(Guid orderId, CreateReviewRequest req, CancellationToken ct)
        => Created("", new { reviewId = await orders.CreateReviewAsync(CurrentUserId, orderId, req, ct) });

    [HttpGet("/api/products/{productId:guid}/reviews")]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<ReviewResponse>>> GetProductReviews(Guid productId, CancellationToken ct)
        => Ok(await orders.GetProductReviewsAsync(productId, ct));
}