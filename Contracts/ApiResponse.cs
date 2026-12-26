namespace Hamkhan.Contracts;

public sealed class ApiResponse<T>
{
    public bool Success { get; set; }
    public string Code { get; set; } = "OK";
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }
    public Dictionary<string, List<string>>? FieldErrors { get; set; }
    public string TraceId { get; set; } = string.Empty;

    public static ApiResponse<T> Ok(T? data, string traceId, string code = "OK", string message = "Operation completed successfully.") => new()
    {
        Success = true,
        Code = code,
        Message = message,
        Data = data,
        FieldErrors = null,
        TraceId = traceId
    };

    public static ApiResponse<T> Fail(
        string code,
        string message,
        string traceId,
        Dictionary<string, List<string>>? fieldErrors = null,
        T? data = default) => new()
    {
        Success = false,
        Code = code,
        Message = message,
        Data = data,
        FieldErrors = fieldErrors,
        TraceId = traceId
    };
}
