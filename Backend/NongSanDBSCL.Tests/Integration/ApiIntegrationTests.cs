using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using NongSanDBSCL.Application.DTOs;

namespace NongSanDBSCL.Tests.Integration;

public sealed class ApiIntegrationTests(ApiTestFactory factory) : IClassFixture<ApiTestFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private async Task<string> LoginAsAsync(string email, string password = "Dbscl@123")
    {
        var res = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, password));
        res.EnsureSuccessStatusCode();
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>();
        return auth!.AccessToken;
    }

    private HttpClient CreateAuthClient(string token)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    [Fact]
    public async Task PublicQrTrace_And_Healthz_ShouldReturn200_WithoutLogin()
    {
        var health = await _client.GetAsync("/healthz");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);

        var traceRes = await _client.GetAsync("/api/trace/XOAI-DT-2026");
        Assert.Equal(HttpStatusCode.OK, traceRes.StatusCode);

        var trace = await traceRes.Content.ReadFromJsonAsync<PublicTraceResponse>();
        Assert.NotNull(trace);
        Assert.Equal("XOAI-DT-2026", trace.BatchCode);
        Assert.True(trace.CultivationLogs.Count >= 2);
    }

    [Fact]
    public async Task ProtectedEndpoint_WithoutJwt_ShouldReturn401()
    {
        var res = await _client.GetAsync("/api/orders/me");
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Admin_TryingToEditOrCancelCustomerOrder_ShouldReturn403Forbidden()
    {
        var token = await LoginAsAsync("admin@dbscl.vn");
        using var adminClient = CreateAuthClient(token);

        var fakeOrderId = Guid.NewGuid();
        var cancelRes = await adminClient.PostAsync($"/api/orders/{fakeOrderId}/cancel", null);
        var confirmRes = await adminClient.PostAsync($"/api/orders/{fakeOrderId}/confirm", null);

        Assert.Equal(HttpStatusCode.Forbidden, cancelRes.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, confirmRes.StatusCode);
    }

    [Fact]
    public async Task HarvestBatch_BeforeQuarantineEnds_ShouldReturn400BadRequest()
    {
        var token = await LoginAsAsync("htx.caolanh@dbscl.vn");
        using var coopClient = CreateAuthClient(token);

        var batches = await coopClient.GetFromJsonAsync<List<BatchSummaryResponse>>("/api/batches/me");
        var growing = batches!.First(b => b.BatchCode == "ST25-ST-2026");

        var res = await coopClient.PostAsJsonAsync(
            $"/api/batches/{growing.Id}/harvest",
            new HarvestRequest(DateOnly.FromDateTime(DateTime.UtcNow)));

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task PlaceOrder_WithSameIdempotencyKey_ShouldReturnSameOrderWithoutDoubleCharge()
    {
        var token = await LoginAsAsync("khach@dbscl.vn");
        using var customerClient = CreateAuthClient(token);

        var catalog = await _client.GetFromJsonAsync<PagedResult<ProductCardDto>>("/api/products?search=Xo%C3%A0i");
        var detail = await _client.GetFromJsonAsync<ProductDetailDto>($"/api/products/{catalog!.Items[0].ProductId}");
        var batchId = detail!.AvailableBatches[0].BatchId;

        var key = $"idem-{Guid.NewGuid():N}";
        var payload = new PlaceOrderRequest("123 Nguyễn Trãi, Ninh Kiều, Cần Thơ", true, [new PlaceOrderItemRequest(batchId, 2)]);

        using var req1 = new HttpRequestMessage(HttpMethod.Post, "/api/orders") { Content = JsonContent.Create(payload) };
        req1.Headers.Add("Idempotency-Key", key);
        var res1 = await customerClient.SendAsync(req1);

        using var req2 = new HttpRequestMessage(HttpMethod.Post, "/api/orders") { Content = JsonContent.Create(payload) };
        req2.Headers.Add("Idempotency-Key", key);
        var res2 = await customerClient.SendAsync(req2);

        Assert.Equal(HttpStatusCode.Created, res1.StatusCode);
        Assert.Equal(HttpStatusCode.OK, res2.StatusCode);

        var order1 = await res1.Content.ReadFromJsonAsync<OrderResponse>();
        var order2 = await res2.Content.ReadFromJsonAsync<OrderResponse>();
        Assert.Equal(order1!.OrderId, order2!.OrderId);
    }

    [Fact]
    public async Task PlaceOrder_ExceedingStock_ShouldReturn409Conflict()
    {
        var token = await LoginAsAsync("khach@dbscl.vn");
        using var customerClient = CreateAuthClient(token);

        var catalog = await _client.GetFromJsonAsync<PagedResult<ProductCardDto>>("/api/products?search=Xo%C3%A0i");
        var detail = await _client.GetFromJsonAsync<ProductDetailDto>($"/api/products/{catalog!.Items[0].ProductId}");
        var batchId = detail!.AvailableBatches[0].BatchId;

        var payload = new PlaceOrderRequest("Cần Thơ", true, [new PlaceOrderItemRequest(batchId, 9999)]);
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/orders") { Content = JsonContent.Create(payload) };
        req.Headers.Add("Idempotency-Key", $"over-{Guid.NewGuid():N}");

        var res = await customerClient.SendAsync(req);
        Assert.Equal(HttpStatusCode.Conflict, res.StatusCode);
    }
}
