using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NongSanDBSCL.Domain.Exceptions;

namespace NongSanDBSCL.API.Middleware;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext ctx, Exception ex, CancellationToken ct)
    {
        var (status, title, detail) = ex switch
        {
            DomainException => (StatusCodes.Status400BadRequest, "Lỗi nghiệp vụ", ex.Message),
            ConflictException => (StatusCodes.Status409Conflict, "Xung đột tồn kho", ex.Message),
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Xung đột dữ liệu", "Dữ liệu vừa thay đổi hoặc sản phẩm đã hết hàng, vui lòng thử lại."),
            UnauthorizedAccessException => (StatusCodes.Status403Forbidden, "Không có quyền truy cập", ex.Message),
            _ => (StatusCodes.Status500InternalServerError, "Lỗi hệ thống", "Đã xảy ra lỗi ngoài ý muốn.")
        };

        if (status >= 500)
        {
            logger.LogError(ex, "Unhandled exception on {Path}", ctx.Request.Path);
        }
        else 
        {
            logger.LogWarning("Handled {Status} on {Path}: {Message}", status, ctx.Request.Path, ex.Message);
        }

        ctx.Response.StatusCode = status;
        await ctx.Response.WriteAsJsonAsync(new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail,
            Instance = ctx.Request.Path
        }, ct);

        return true;
    }
}