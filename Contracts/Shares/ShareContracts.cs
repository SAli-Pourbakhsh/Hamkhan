using Hamkhan.Contracts.Articles;
using Hamkhan.Contracts.Auth;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;

namespace Hamkhan.Contracts.Shares;

public sealed class CreateShareRequest
{
    public int UserArticleId { get; set; }
    public int RecipientUserId { get; set; }
    public bool CanViewMetadata { get; set; } = true;
    public bool CanViewArticleFile { get; set; }
    public bool CanViewSummary { get; set; }
    public bool CanComment { get; set; }
    public bool CanViewReadingProgress { get; set; }
}

public sealed class ShareDto
{
    public int ArticleShareId { get; set; }
    public int UserArticleId { get; set; }
    public int RecipientUserId { get; set; }
    public bool CanViewMetadata { get; set; }
    public bool CanViewArticleFile { get; set; }
    public bool CanViewSummary { get; set; }
    public bool CanComment { get; set; }
    public bool CanViewReadingProgress { get; set; }
    public bool IsActive { get; set; }
    public string SharedAt { get; set; } = string.Empty;
    public string? RevokedAt { get; set; }

    public ArticleDto? Article { get; set; }
    public UserDto? Owner { get; set; }
    public UserDto? Recipient { get; set; }
    public Summary? Summary { get; set; }
    public List<Attachment> ArticleAttachments { get; set; } = new();
    public List<Attachment> SummaryAttachments { get; set; } = new();
    public ReadingStatus? OwnerReadingStatus { get; set; }
}
