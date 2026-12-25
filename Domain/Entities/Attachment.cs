namespace Hamkhan.Domain.Entities;

public sealed class Attachment
{
    public int AttachmentId { get; set; }
    public int? ArticleId { get; set; }
    public int? SummaryId { get; set; }
    public string OriginalFileName { get; set; } = string.Empty;
    public string StoredFileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = "application/pdf";
    public long FileSizeBytes { get; set; }
    public string UploadedAt { get; set; } = string.Empty;
    public int UploadedByUserId { get; set; }
}
