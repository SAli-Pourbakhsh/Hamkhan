using System.Text.Json;
using System.Text.Json.Serialization;
using Hamkhan.Contracts;

namespace Hamkhan.Middleware;

public sealed class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            var traceId = context.TraceIdentifier;
            _logger.LogError(ex, "Unhandled exception for {Method} {Path} [TraceId={TraceId}]",
                context.Request.Method, context.Request.Path, traceId);

            if (context.Response.HasStarted)
            {
                throw;
            }

            context.Response.Clear();
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/json; charset=utf-8";

            // Never expose stack trace or internal exception details to clients
            var payload = ApiResponse<object>.Fail(
                "INTERNAL_SERVER_ERROR",
                "An unexpected server error occurred. Please try again later.",
                traceId);

            await context.Response.WriteAsync(JsonSerializer.Serialize(payload, JsonOpts));
        }
    }
}
