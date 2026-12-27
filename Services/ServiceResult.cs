namespace Hamkhan.Services;

public sealed class ServiceResult<T>
{
    public bool IsSuccess { get; init; }
    public int StatusCode { get; init; }
    public string Code { get; init; } = "OK";
    public string Message { get; init; } = string.Empty;
    public T? Data { get; init; }
    public Dictionary<string, List<string>>? FieldErrors { get; init; }

    public static ServiceResult<T> Ok(T data, string code = "OK", string message = "Operation completed successfully.", int statusCode = 200) => new()
    {
        IsSuccess = true,
        StatusCode = statusCode,
        Code = code,
        Message = message,
        Data = data
    };

    public static ServiceResult<T> Created(T data, string code = "CREATED", string message = "Resource created successfully.") =>
        Ok(data, code, message, 201);

    public static ServiceResult<T> Fail(
        int statusCode,
        string code,
        string message,
        Dictionary<string, List<string>>? fieldErrors = null,
        T? data = default) => new()
    {
        IsSuccess = false,
        StatusCode = statusCode,
        Code = code,
        Message = message,
        FieldErrors = fieldErrors,
        Data = data
    };

    public static ServiceResult<T> ValidationError(Dictionary<string, List<string>> fieldErrors, string message = "One or more validation errors occurred.") =>
        Fail(400, "VALIDATION_ERROR", message, fieldErrors);
}
