using Hamkhan.Services.Interfaces;

namespace Hamkhan.Services.Implementations;

public sealed class FileStorageService : IFileStorageService
{
    private readonly string _uploadsDir;

    public FileStorageService(IWebHostEnvironment env)
    {
        _uploadsDir = Path.Combine(env.ContentRootPath, "App_Data", "Uploads");
        Directory.CreateDirectory(_uploadsDir);
    }

    public async Task<string> SavePdfAsync(Stream content, CancellationToken ct = default)
    {
        Directory.CreateDirectory(_uploadsDir);
        var storedFileName = $"{Guid.NewGuid():N}.pdf";
        var fullPath = Path.Combine(_uploadsDir, storedFileName);
        await using var fs = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None);
        await content.CopyToAsync(fs, ct);
        return storedFileName;
    }

    public Task<Stream?> OpenReadAsync(string storedFileName, CancellationToken ct = default)
    {
        var safeName = Path.GetFileName(storedFileName);
        var fullPath = Path.Combine(_uploadsDir, safeName);
        if (!File.Exists(fullPath))
        {
            return Task.FromResult<Stream?>(null);
        }
        Stream stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.Read);
        return Task.FromResult<Stream?>(stream);
    }

    public void DeleteIfExists(string storedFileName)
    {
        if (string.IsNullOrWhiteSpace(storedFileName)) return;
        var safeName = Path.GetFileName(storedFileName);
        if (string.Equals(safeName, ".gitkeep", StringComparison.OrdinalIgnoreCase)) return;
        var fullPath = Path.Combine(_uploadsDir, safeName);
        if (File.Exists(fullPath))
        {
            try { File.Delete(fullPath); } catch { /* ignore */ }
        }
    }
}
