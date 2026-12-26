using System.Text;
using System.Text.Json;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;

namespace Hamkhan.Data;

public sealed class AuditLogStore : IAuditLogStore
{
    private const int MaxEntries = 200;

    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly string _filePath;
    private readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = true
    };

    private List<AuditLogEntry> _entries = new();
    private int _nextId = 1;
    private bool _loaded;

    public AuditLogStore(IWebHostEnvironment env)
    {
        var appData = Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(appData);
        _filePath = Path.Combine(appData, "audit.runtime.json");
    }

    public async Task RecordAsync(
        int? actorUserId,
        string actorName,
        string actionCode,
        string targetType,
        string targetId,
        string outcome,
        string details,
        CancellationToken ct = default)
    {
        await EnsureLoadedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            var entry = new AuditLogEntry
            {
                AuditId = _nextId++,
                TimestampUtc = DateTime.UtcNow.ToString("O"),
                ActorUserId = actorUserId,
                ActorName = string.IsNullOrWhiteSpace(actorName) ? "System" : actorName.Trim(),
                ActionCode = actionCode,
                TargetType = targetType,
                TargetId = targetId,
                Outcome = string.Equals(outcome, "DENIED", StringComparison.OrdinalIgnoreCase) ? "DENIED" : "SUCCESS",
                Details = details ?? string.Empty
            };

            _entries.Insert(0, entry);
            if (_entries.Count > MaxEntries)
            {
                _entries = _entries.Take(MaxEntries).ToList();
            }

            await PersistInternalAsync(ct);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<List<AuditLogEntry>> GetLatestAsync(int limit = 10, CancellationToken ct = default)
    {
        await EnsureLoadedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            var safeLimit = Math.Clamp(limit, 1, 50);
            return _entries.Take(safeLimit).ToList();
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task ResetAsync(CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            _entries = new List<AuditLogEntry>();
            _nextId = 1;
            if (File.Exists(_filePath))
            {
                File.Delete(_filePath);
            }
            _loaded = true;
        }
        finally
        {
            _lock.Release();
        }
    }

    private async Task EnsureLoadedAsync(CancellationToken ct)
    {
        if (_loaded) return;
        await _lock.WaitAsync(ct);
        try
        {
            if (_loaded) return;
            if (File.Exists(_filePath))
            {
                var json = await File.ReadAllTextAsync(_filePath, ct);
                var parsed = JsonSerializer.Deserialize<List<AuditLogEntry>>(json, _jsonOptions);
                _entries = parsed ?? new List<AuditLogEntry>();
                _nextId = _entries.Count > 0 ? _entries.Max(e => e.AuditId) + 1 : 1;
            }
            _loaded = true;
        }
        finally
        {
            _lock.Release();
        }
    }

    private async Task PersistInternalAsync(CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(_entries, _jsonOptions);
        var tmp = _filePath + ".tmp";
        await File.WriteAllTextAsync(tmp, json, Encoding.UTF8, ct);
        File.Move(tmp, _filePath, overwrite: true);
    }
}
