using Hamkhan.Domain.Entities;

namespace Hamkhan.Data.Interfaces;

public interface IHamkhanDataStore
{
    Task InitializeAsync(CancellationToken ct = default);
    Task<T> ReadAsync<T>(Func<HamkhanDatabase, T> reader, CancellationToken ct = default);
    Task<T> WriteAsync<T>(Func<HamkhanDatabase, T> writer, CancellationToken ct = default);
    Task WriteAsync(Action<HamkhanDatabase> writer, CancellationToken ct = default);
    Task<T> ReadNotificationsAsync<T>(Func<List<NotificationEntity>, T> reader, CancellationToken ct = default);
    Task WriteNotificationsAsync(Action<List<NotificationEntity>> writer, CancellationToken ct = default);
    Task ResetAsync(CancellationToken ct = default);
    Task<string> ExportJsonAsync(CancellationToken ct = default);
    Task<string> ExportSanitizedJsonAsync(CancellationToken ct = default);
}
