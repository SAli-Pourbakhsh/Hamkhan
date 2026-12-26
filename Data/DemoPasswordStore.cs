using System.Text;
using System.Text.Json;

namespace Hamkhan.Data;

public sealed class DemoPasswordStore
{
    public const string DefaultDemoPassword = "Hamkhan@1234";

    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly string _filePath;
    private Dictionary<string, string> _passwords = new(StringComparer.OrdinalIgnoreCase);
    private bool _loaded;

    public DemoPasswordStore(IWebHostEnvironment env)
    {
        var appData = Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(appData);
        _filePath = Path.Combine(appData, "demo-passwords.json");
    }

    public async Task<bool> VerifyAsync(string email, string password, CancellationToken ct = default)
    {
        await EnsureLoadedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            var key = NormalizeEmail(email);
            var expected = _passwords.TryGetValue(key, out var stored) ? stored : DefaultDemoPassword;
            return string.Equals(expected, password, StringComparison.Ordinal);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task SetPasswordAsync(string email, string newPassword, CancellationToken ct = default)
    {
        await EnsureLoadedAsync(ct);
        await _lock.WaitAsync(ct);
        try
        {
            _passwords[NormalizeEmail(email)] = newPassword;
            await PersistInternalAsync(ct);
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
            _passwords = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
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
                var parsed = JsonSerializer.Deserialize<Dictionary<string, string>>(json);
                _passwords = parsed != null
                    ? new Dictionary<string, string>(parsed, StringComparer.OrdinalIgnoreCase)
                    : new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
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
        var json = JsonSerializer.Serialize(_passwords, new JsonSerializerOptions { WriteIndented = true });
        var tmp = _filePath + ".tmp";
        await File.WriteAllTextAsync(tmp, json, Encoding.UTF8, ct);
        File.Move(tmp, _filePath, overwrite: true);
    }

    private static string NormalizeEmail(string email) => (email ?? string.Empty).Trim().ToLowerInvariant();
}
