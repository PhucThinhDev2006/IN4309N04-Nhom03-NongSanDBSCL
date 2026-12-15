using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.API.Security;
using NongSanDBSCL.Application.DTOs;
using NongSanDBSCL.Application.Services;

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
}