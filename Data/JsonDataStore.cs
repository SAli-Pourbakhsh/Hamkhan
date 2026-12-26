using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;

namespace Hamkhan.Data;

public sealed class JsonDataStore : IHamkhanDataStore
{
    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly string _seedPath;
    private readonly string _runtimePath;
    private readonly string _notificationsPath;
    private readonly string _uploadsDir;
    private readonly JsonSerializerOptions _jsonOptions;

    private HamkhanDatabase _db = new();
    private List<NotificationEntity> _notifications = new();
    private bool _initialized;

    public JsonDataStore(IWebHostEnvironment env)
    {
        var contentRoot = env.ContentRootPath;
        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(contentRoot, "wwwroot")
            : env.WebRootPath;

        _seedPath = Path.Combine(webRoot, "data", "hamkhan.seed.json");
        var appDataDir = Path.Combine(contentRoot, "App_Data");
        Directory.CreateDirectory(appDataDir);

        _runtimePath = Path.Combine(appDataDir, "hamkhan.runtime.json");
        _notificationsPath = Path.Combine(appDataDir, "notifications.runtime.json");
        _uploadsDir = Path.Combine(appDataDir, "Uploads");
        Directory.CreateDirectory(_uploadsDir);

        _jsonOptions = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            PropertyNameCaseInsensitive = true,
            WriteIndented = true
        };
        _jsonOptions.Converters.Add(new JsonStringEnumConverter());
    }

    public async Task InitializeAsync(CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            if (_initialized) return;

            if (File.Exists(_runtimePath))
            {
                var json = await File.ReadAllTextAsync(_runtimePath, ct);
                _db = JsonSerializer.Deserialize<HamkhanDatabase>(json, _jsonOptions) ?? new HamkhanDatabase();
            }
            else
            {
                await LoadFromSeedInternalAsync(ct);
                await PersistDbInternalAsync(ct);
            }

            if (File.Exists(_notificationsPath))
            {
                var nJson = await File.ReadAllTextAsync(_notificationsPath, ct);
                _notifications = JsonSerializer.Deserialize<List<NotificationEntity>>(nJson, _jsonOptions) ?? SeedNotifications(_db);
            }
            else
            {
                _notifications = SeedNotifications(_db);
                await PersistNotificationsInternalAsync(ct);
            }

            EnsureSeededAttachmentPlaceholders();
            _initialized = true;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<T> ReadAsync<T>(Func<HamkhanDatabase, T> reader, CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            return reader(_db);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<T> WriteAsync<T>(Func<HamkhanDatabase, T> writer, CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            var result = writer(_db);
            await PersistDbInternalAsync(ct);
            return result;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task WriteAsync(Action<HamkhanDatabase> writer, CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            writer(_db);
            await PersistDbInternalAsync(ct);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<T> ReadNotificationsAsync<T>(Func<List<NotificationEntity>, T> reader, CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            return reader(_notifications);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task WriteNotificationsAsync(Action<List<NotificationEntity>> writer, CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            writer(_notifications);
            await PersistNotificationsInternalAsync(ct);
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
            await LoadFromSeedInternalAsync(ct);
            await PersistDbInternalAsync(ct);

            _notifications = SeedNotifications(_db);
            await PersistNotificationsInternalAsync(ct);

            // Clean up non-seeded uploaded PDF files while preserving .gitkeep
            var seededStoredNames = _db.Attachments
                .Select(a => a.StoredFileName)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            if (Directory.Exists(_uploadsDir))
            {
                foreach (var file in Directory.GetFiles(_uploadsDir))
                {
                    var name = Path.GetFileName(file);
                    if (string.Equals(name, ".gitkeep", StringComparison.OrdinalIgnoreCase)) continue;
                    if (!seededStoredNames.Contains(name))
                    {
                        try { File.Delete(file); } catch { /* ignore cleanup race */ }
                    }
                }
            }

            EnsureSeededAttachmentPlaceholders();
            _initialized = true;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<string> ExportJsonAsync(CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            return JsonSerializer.Serialize(_db, _jsonOptions);
        }
        finally
        {
            _lock.Release();
        }
    }

    // BR-19: Sanitized admin export excluding private personalNotes and summaries
    public async Task<string> ExportSanitizedJsonAsync(CancellationToken ct = default)
    {
        await EnsureInitializedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            var sanitized = new HamkhanDatabase
            {
                SchemaVersion = _db.SchemaVersion,
                Users = _db.Users,
                Categories = _db.Categories,
                Articles = _db.Articles,
                ArticleCategories = _db.ArticleCategories,
                UserArticles = _db.UserArticles,
                Summaries = new List<Summary>(),
                PersonalNotes = new List<PersonalNote>(),
                ArticleShares = _db.ArticleShares,
                Comments = _db.Comments,
                Reviews = _db.Reviews,
                Attachments = _db.Attachments
            };
            return JsonSerializer.Serialize(sanitized, _jsonOptions);
        }
        finally
        {
            _lock.Release();
        }
    }

    private async Task EnsureInitializedAsync(CancellationToken ct)
    {
        if (!_initialized)
        {
            await InitializeAsync(ct);
        }
    }

    private async Task LoadFromSeedInternalAsync(CancellationToken ct)
    {
        if (!File.Exists(_seedPath))
        {
            throw new FileNotFoundException("Seed file was not found.", _seedPath);
        }
        var json = await File.ReadAllTextAsync(_seedPath, ct);
        _db = JsonSerializer.Deserialize<HamkhanDatabase>(json, _jsonOptions) ?? new HamkhanDatabase();
    }

    private async Task PersistDbInternalAsync(CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(_db, _jsonOptions);
        var tmpPath = _runtimePath + ".tmp";
        await File.WriteAllTextAsync(tmpPath, json, Encoding.UTF8, ct);
        File.Move(tmpPath, _runtimePath, overwrite: true);
    }

    private async Task PersistNotificationsInternalAsync(CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(_notifications, _jsonOptions);
        var tmpPath = _notificationsPath + ".tmp";
        await File.WriteAllTextAsync(tmpPath, json, Encoding.UTF8, ct);
        File.Move(tmpPath, _notificationsPath, overwrite: true);
    }

    private void EnsureSeededAttachmentPlaceholders()
    {
        Directory.CreateDirectory(_uploadsDir);
        foreach (var att in _db.Attachments)
        {
            if (string.IsNullOrWhiteSpace(att.StoredFileName)) continue;
            var safeName = Path.GetFileName(att.StoredFileName);
            var fullPath = Path.Combine(_uploadsDir, safeName);
            if (!File.Exists(fullPath))
            {
                var pdfBytes = BuildMinimalValidPdf(att.OriginalFileName);
                File.WriteAllBytes(fullPath, pdfBytes);
            }
        }
    }

    private static byte[] BuildMinimalValidPdf(string title)
    {
        var safeTitle = new string((title ?? "HAMKHAN Document")
            .Where(c => c >= 32 && c <= 126 && c != '(' && c != ')' && c != '\\')
            .ToArray());
        if (string.IsNullOrWhiteSpace(safeTitle)) safeTitle = "HAMKHAN Document";

        var content = $"BT /F1 14 Tf 50 750 Td (HAMKHAN Phase 3 Sample PDF: {safeTitle}) Tj ET";
        var sb = new StringBuilder();
        sb.Append("%PDF-1.4\n");
        var offsets = new List<int>();

        offsets.Add(sb.Length);
        sb.Append("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        offsets.Add(sb.Length);
        sb.Append("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

        offsets.Add(sb.Length);
        sb.Append("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n");

        offsets.Add(sb.Length);
        sb.Append($"4 0 obj\n<< /Length {content.Length} >>\nstream\n{content}\nendstream\nendobj\n");

        offsets.Add(sb.Length);
        sb.Append("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

        var xrefPos = sb.Length;
        sb.Append($"xref\n0 {offsets.Count + 1}\n");
        sb.Append("0000000000 65535 f \n");
        foreach (var off in offsets)
        {
            sb.Append($"{off:D10} 00000 n \n");
        }
        sb.Append($"trailer\n<< /Size {offsets.Count + 1} /Root 1 0 R >>\nstartxref\n{xrefPos}\n%%EOF\n");
        return Encoding.ASCII.GetBytes(sb.ToString());
    }

    private static List<NotificationEntity> SeedNotifications(HamkhanDatabase db)
    {
        string UserName(int id) => db.Users.FirstOrDefault(u => u.UserId == id)?.FullName ?? $"User #{id}";
        string ArticleTitle(int id) => db.Articles.FirstOrDefault(a => a.ArticleId == id)?.Title ?? $"Article #{id}";

        return new List<NotificationEntity>
        {
            new()
            {
                Id = "n-101",
                UserId = 1,
                Type = "comment",
                Code = "NOTIF_NEW_COMMENT",
                ActorName = UserName(3),
                SubjectTitle = ArticleTitle(102),
                Href = "/Sharing/Feedback",
                CreatedAt = "2026-11-20T14:30:00Z",
                IsRead = false
            },
            new()
            {
                Id = "n-102",
                UserId = 1,
                Type = "review",
                Code = "NOTIF_NEW_REVIEW",
                ActorName = UserName(2),
                SubjectTitle = ArticleTitle(101),
                Href = "/Sharing/Feedback",
                CreatedAt = "2026-11-19T10:15:00Z",
                IsRead = false
            },
            new()
            {
                Id = "n-103",
                UserId = 1,
                Type = "share",
                Code = "NOTIF_NEW_SHARE",
                ActorName = UserName(3),
                SubjectTitle = ArticleTitle(103),
                Href = "/Sharing/SharedWithMe",
                CreatedAt = "2026-11-18T16:45:00Z",
                IsRead = true
            },
            new()
            {
                Id = "n-201",
                UserId = 3,
                Type = "share",
                Code = "NOTIF_NEW_SHARE",
                ActorName = UserName(1),
                SubjectTitle = ArticleTitle(102),
                Href = "/Sharing/SharedWithMe",
                CreatedAt = "2026-11-20T11:20:00Z",
                IsRead = false
            },
            new()
            {
                Id = "n-301",
                UserId = 2,
                Type = "system",
                Code = "NOTIF_WEEKLY_REPORT",
                ActorName = "System",
                SubjectTitle = "RPT-01..RPT-05",
                Href = "/Admin/Reports",
                CreatedAt = "2026-11-20T08:00:00Z",
                IsRead = false
            }
        };
    }
}
