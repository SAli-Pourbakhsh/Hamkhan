using System.Diagnostics;
using Hamkhan.Security;

namespace Hamkhan.Middleware;

public sealed class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RequestLoggingMiddleware> _logger;

    public RequestLoggingMiddleware(RequestDelegate next, ILogger<RequestLoggingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var sw = Stopwatch.StartNew();
        await _next(context);
        sw.Stop();

        var userCtx = context.RequestServices.GetService<ICurrentUserContext>();
        var uid = userCtx?.UserId?.ToString() ?? "anonymous";
        var role = userCtx?.Role?.ToString() ?? "none";

        _logger.LogInformation(
            "HTTP {Method} {Path} => {StatusCode} in {ElapsedMs}ms | UserId={UserId} Role={Role} TraceId={TraceId}",
            context.Request.Method,
            context.Request.Path,
            context.Response.StatusCode,
            sw.ElapsedMilliseconds,
            uid,
            role,
            context.TraceIdentifier);
    }
}
