using System.Globalization;
using System.Text;
using Hamkhan.Contracts.Admin;
using Hamkhan.Contracts.Articles;
using Hamkhan.Contracts.Auth;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class AdminService : IAdminService
{
    private readonly IUserRepository _users;
    private readonly IArticleRepository _articles;
    private readonly ICategoryRepository _categories;
    private readonly IReadingListRepository _readingList;
    private readonly IShareRepository _shares;
    private readonly IFeedbackRepository _feedback;
    private readonly IAttachmentRepository _attachments;
    private readonly CategoryValidator _catValidator;
    private readonly IAuditLogStore _auditLogs;

    public AdminService(
        IUserRepository users,
        IArticleRepository articles,
        ICategoryRepository categories,
        IReadingListRepository readingList,
        IShareRepository shares,
        IFeedbackRepository feedback,
        IAttachmentRepository attachments,
        CategoryValidator catValidator,
        IAuditLogStore auditLogs)
    {
        _users = users;
        _articles = articles;
        _categories = categories;
        _readingList = readingList;
        _shares = shares;
        _feedback = feedback;
        _attachments = attachments;
        _catValidator = catValidator;
        _auditLogs = auditLogs;
    }

    // SC-19 | BR-19: Aggregate admin overview (zero PersonalNote or Summary text)
    public async Task<ServiceResult<AdminOverviewDto>> GetOverviewAsync(CancellationToken ct = default)
    {
        var users = await _users.GetAllAsync(ct);
        var articles = await _articles.GetAllAsync(ct);
        var categories = await _categories.GetAllAsync(ct);
        var acs = await _categories.GetArticleCategoriesAsync(ct);
        var uas = await _readingList.GetAllAsync(ct);
        var shares = await _shares.GetAllAsync(ct);
        var comments = await _feedback.GetAllCommentsAsync(ct);
        var reviews = await _feedback.GetAllReviewsAsync(ct);
        var atts = await _attachments.GetAllAsync(ct);

        var avgRev = reviews.Count > 0
            ? Math.Round(reviews.Average(r => r.OverallAverage), 2, MidpointRounding.AwayFromZero)
            : 0m;

        var dto = new AdminOverviewDto
        {
            TotalUsers = users.Count,
            ActiveUsers = users.Count(u => u.IsActive),
            InactiveUsers = users.Count(u => !u.IsActive),
            TotalArticles = articles.Count,
            TotalCategories = categories.Count,
            TotalShares = shares.Count,
            ActiveShares = shares.Count(s => s.IsActive),
            TotalComments = comments.Count,
            TotalReviews = reviews.Count,
            TotalUserArticles = uas.Count,
            TotalAttachments = atts.Count,
            AverageReviewScore = avgRev,
            ToReadCount = uas.Count(u => u.ReadingStatus == ReadingStatus.TO_READ),
            InProgressCount = uas.Count(u => u.ReadingStatus == ReadingStatus.IN_PROGRESS),
            CompletedCount = uas.Count(u => u.ReadingStatus == ReadingStatus.COMPLETED),
            ArticlesPerCategory = categories.Select(c => new ChartPointDto
            {
                Label = c.Name,
                Value = acs.Count(ac => ac.CategoryId == c.CategoryId)
            }).ToList()
        };

        return ServiceResult<AdminOverviewDto>.Ok(dto);
    }

    // SC-20 | BR-19: Server-side filtered & paginated user management
    public async Task<ServiceResult<PagedResult<UserDto>>> GetUsersAsync(AdminUserFilterQuery query, CancellationToken ct = default)
    {
        var list = await _users.GetAllAsync(ct);

        if (!string.IsNullOrWhiteSpace(query.Query))
        {
            var q = query.Query.Trim().ToLowerInvariant();
            list = list.Where(u =>
                u.FullName.ToLowerInvariant().Contains(q) ||
                u.Email.ToLowerInvariant().Contains(q) ||
                u.AcademicAffiliation.ToLowerInvariant().Contains(q)).ToList();
        }

        if (!string.IsNullOrWhiteSpace(query.Role) && !string.Equals(query.Role, "ALL", StringComparison.OrdinalIgnoreCase))
        {
            if (Enum.TryParse<UserRole>(query.Role, true, out var r))
                list = list.Where(u => u.Role == r).ToList();
        }

        if (string.Equals(query.Status, "ACTIVE", StringComparison.OrdinalIgnoreCase))
            list = list.Where(u => u.IsActive).ToList();
        else if (string.Equals(query.Status, "INACTIVE", StringComparison.OrdinalIgnoreCase))
            list = list.Where(u => !u.IsActive).ToList();

        var pageSize = Math.Clamp(query.PageSize, 1, 50);
        var totalCount = list.Count;
        var totalPages = Math.Max(1, (int)Math.Ceiling(totalCount / (double)pageSize));
        var page = Math.Clamp(query.Page, 1, totalPages);
        var paged = list.Skip((page - 1) * pageSize).Take(pageSize).Select(AuthService.ToDto).ToList();

        return ServiceResult<PagedResult<UserDto>>.Ok(new PagedResult<UserDto>
        {
            Items = paged,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = totalPages
        });
    }

    // SC-20 | BR-19: Toggle user active state (admin cannot deactivate self)
    public async Task<ServiceResult<UserDto>> ToggleUserActiveAsync(int targetUserId, int adminUserId, CancellationToken ct = default)
    {
        if (targetUserId == adminUserId)
            return ServiceResult<UserDto>.Fail(400, "CANNOT_DEACTIVATE_SELF", "Administrators cannot deactivate their own account.");

        var user = await _users.GetByIdAsync(targetUserId, ct);
        if (user == null)
            return ServiceResult<UserDto>.Fail(404, "USER_NOT_FOUND", "User was not found.");

        user.IsActive = !user.IsActive;
        var updated = await _users.UpdateAsync(user, ct);
        var admin = await _users.GetByIdAsync(adminUserId, ct);
        await _auditLogs.RecordAsync(
            adminUserId,
            admin?.FullName ?? $"Admin #{adminUserId}",
            "USER_STATUS_TOGGLED",
            "User",
            targetUserId.ToString(),
            "SUCCESS",
            $"targetUserId={targetUserId}, isActive={updated!.IsActive}",
            ct);
        return ServiceResult<UserDto>.Ok(AuthService.ToDto(updated!), "USER_STATUS_UPDATED", "User active status updated.");
    }

    public async Task<ServiceResult<List<AdminCategoryDto>>> GetCategoriesAsync(string? query = null, bool onlyActive = false, CancellationToken ct = default)
    {
        var cats = await _categories.GetAllAsync(ct);
        var acs = await _categories.GetArticleCategoriesAsync(ct);
        if (onlyActive) cats = cats.Where(c => c.IsActive).ToList();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var q = query.Trim().ToLowerInvariant();
            cats = cats.Where(c => c.Name.ToLowerInvariant().Contains(q) || c.Slug.ToLowerInvariant().Contains(q)).ToList();
        }

        var dtos = cats.Select(c => new AdminCategoryDto
        {
            CategoryId = c.CategoryId,
            Name = c.Name,
            Slug = c.Slug,
            Description = c.Description,
            IsActive = c.IsActive,
            ArticleCount = acs.Count(ac => ac.CategoryId == c.CategoryId)
        }).ToList();

        return ServiceResult<List<AdminCategoryDto>>.Ok(dtos);
    }

    // SC-21 | BR-19: Create category
    public async Task<ServiceResult<Category>> CreateCategoryAsync(SaveCategoryRequest req, CancellationToken ct = default)
    {
        var errors = _catValidator.ValidateSave(req);
        if (errors.Count > 0) return ServiceResult<Category>.ValidationError(errors);

        var slug = req.Slug.Trim().ToLowerInvariant();
        if (await _categories.GetBySlugAsync(slug, ct) != null)
            return ServiceResult<Category>.Fail(409, "DUPLICATE_CATEGORY_SLUG", "A category with this slug already exists.");

        var created = await _categories.AddAsync(new Category
        {
            Name = req.Name.Trim(),
            Slug = slug,
            Description = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim(),
            IsActive = req.IsActive
        }, ct);
        return ServiceResult<Category>.Created(created, "CATEGORY_CREATED", "Category created successfully.");
    }

    // SC-21 | BR-19: Update category
    public async Task<ServiceResult<Category>> UpdateCategoryAsync(int categoryId, SaveCategoryRequest req, CancellationToken ct = default)
    {
        var existing = await _categories.GetByIdAsync(categoryId, ct);
        if (existing == null) return ServiceResult<Category>.Fail(404, "CATEGORY_NOT_FOUND", "Category was not found.");

        var errors = _catValidator.ValidateSave(req);
        if (errors.Count > 0) return ServiceResult<Category>.ValidationError(errors);

        var slug = req.Slug.Trim().ToLowerInvariant();
        var dup = await _categories.GetBySlugAsync(slug, ct);
        if (dup != null && dup.CategoryId != categoryId)
            return ServiceResult<Category>.Fail(409, "DUPLICATE_CATEGORY_SLUG", "Another category already uses this slug.");

        existing.Name = req.Name.Trim();
        existing.Slug = slug;
        existing.Description = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim();
        existing.IsActive = req.IsActive;
        var updated = await _categories.UpdateAsync(existing, ct);
        return ServiceResult<Category>.Ok(updated!, "CATEGORY_UPDATED", "Category updated successfully.");
    }

    public async Task<ServiceResult<Category>> ToggleCategoryActiveAsync(int categoryId, CancellationToken ct = default)
    {
        var existing = await _categories.GetByIdAsync(categoryId, ct);
        if (existing == null) return ServiceResult<Category>.Fail(404, "CATEGORY_NOT_FOUND", "Category was not found.");

        existing.IsActive = !existing.IsActive;
        var updated = await _categories.UpdateAsync(existing, ct);
        return ServiceResult<Category>.Ok(updated!, "CATEGORY_STATUS_UPDATED", "Category active status updated.");
    }

    // SC-21 | BR-19: Safe permanent delete with mandatory reassignment preserving assignedAt
    public async Task<ServiceResult<DeleteCategoryResult>> DeleteCategoryAsync(int categoryId, DeleteCategoryRequest? req, int? actingAdminId = null, CancellationToken ct = default)
    {
        var allCats = await _categories.GetAllAsync(ct);
        var cat = allCats.FirstOrDefault(c => c.CategoryId == categoryId);
        if (cat == null) return ServiceResult<DeleteCategoryResult>.Fail(404, "CATEGORY_NOT_FOUND", "Category was not found.");

        var acs = await _categories.GetArticleCategoriesAsync(ct);
        var linkedCount = acs.Count(ac => ac.CategoryId == categoryId);
        int? repId = req?.ReplacementCategoryId;

        if (linkedCount > 0)
        {
            var others = allCats.Where(c => c.CategoryId != categoryId).ToList();
            if (others.Count == 0)
                return ServiceResult<DeleteCategoryResult>.Fail(400, "NO_REPLACEMENT_AVAILABLE", "Cannot delete the only category with linked articles.");

            if (!repId.HasValue || repId.Value == categoryId || others.All(c => c.CategoryId != repId.Value))
                return ServiceResult<DeleteCategoryResult>.Fail(400, "REPLACEMENT_CATEGORY_REQUIRED", "A valid replacement category is required before deleting a category with linked articles.");
        }

        var (deletedName, replacementName, movedCount) = await _categories.DeleteWithReassignmentAsync(categoryId, repId, ct);
        var admin = actingAdminId.HasValue ? await _users.GetByIdAsync(actingAdminId.Value, ct) : null;
        await _auditLogs.RecordAsync(
            actingAdminId,
            admin?.FullName ?? (actingAdminId.HasValue ? $"Admin #{actingAdminId.Value}" : "Administrator"),
            "CATEGORY_DELETED",
            "Category",
            categoryId.ToString(),
            "SUCCESS",
            $"categoryId={categoryId}, replacementId={(repId.HasValue ? repId.Value.ToString() : "none")}, moved={movedCount}",
            ct);
        return ServiceResult<DeleteCategoryResult>.Ok(new DeleteCategoryResult
        {
            DeletedName = deletedName,
            ReplacementName = replacementName,
            MovedCount = movedCount
        }, "CATEGORY_DELETED", "Category deleted successfully.");
    }

    // SC-22 | BR-19: 5 aggregate analytical reports (RPT-01..RPT-05), zero private text
    public async Task<ServiceResult<ReportResultDto>> GetReportAsync(string reportCode, ReportFilterQuery query, CancellationToken ct = default)
    {
        var code = (reportCode ?? string.Empty).Trim().ToUpperInvariant();
        var time = (query.Time ?? "ALL").Trim();
        var status = (query.Status ?? "ALL").Trim().ToUpperInvariant();
        var catId = query.CategoryId;

        bool MatchMonth(string? iso) =>
            time == "ALL" || (time != "EMPTY" && (iso ?? string.Empty).StartsWith(time, StringComparison.OrdinalIgnoreCase));

        var result = new ReportResultDto { ReportCode = code };

        if (code == "RPT-01")
        {
            var users = (await _users.GetAllAsync(ct)).Where(u => MatchMonth(u.CreatedAt)).ToList();
            if (status == "ACTIVE") users = users.Where(u => u.IsActive).ToList();
            if (status == "INACTIVE") users = users.Where(u => !u.IsActive).ToList();
            if (users.Count == 0) { result.IsEmpty = true; return ServiceResult<ReportResultDto>.Ok(result); }

            var activeCnt = users.Count(u => u.IsActive);
            result.Metrics["total"] = users.Count;
            result.Metrics["active"] = activeCnt;
            result.Metrics["activeRate"] = Math.Round(activeCnt * 100m / users.Count, 0);
            result.Chart = users
                .GroupBy(u => u.CreatedAt.Length >= 7 ? u.CreatedAt[..7] : "N/A")
                .OrderBy(g => g.Key)
                .Select(g => new ChartPointDto { Label = g.Key, Value = g.Count() }).ToList();
            result.Rows = users.Select(u => new Dictionary<string, object?>
            {
                ["fullName"] = u.FullName,
                ["role"] = u.Role.ToString(),
                ["isActive"] = u.IsActive,
                ["createdAt"] = u.CreatedAt
            }).ToList();
            return ServiceResult<ReportResultDto>.Ok(result);
        }

        if (code == "RPT-02")
        {
            if (time == "EMPTY") { result.IsEmpty = true; return ServiceResult<ReportResultDto>.Ok(result); }
            var articles = await _articles.GetAllAsync(ct);
            var cats = await _categories.GetAllAsync(ct);
            var acs = await _categories.GetArticleCategoriesAsync(ct);
            if (catId.HasValue && catId.Value > 0)
            {
                var ids = acs.Where(ac => ac.CategoryId == catId.Value).Select(ac => ac.ArticleId).ToHashSet();
                articles = articles.Where(a => ids.Contains(a.ArticleId)).ToList();
            }
            if (articles.Count == 0) { result.IsEmpty = true; return ServiceResult<ReportResultDto>.Ok(result); }

            var artIdSet = articles.Select(a => a.ArticleId).ToHashSet();
            var withDoi = articles.Count(a => !string.IsNullOrWhiteSpace(a.Doi));
            result.Metrics["total"] = articles.Count;
            result.Metrics["withDoi"] = withDoi;
            result.Metrics["withoutDoi"] = articles.Count - withDoi;
            result.Chart = cats
                .Select(c => new ChartPointDto { Label = c.Name, Value = acs.Count(ac => ac.CategoryId == c.CategoryId && artIdSet.Contains(ac.ArticleId)) })
                .Where(x => x.Value > 0).ToList();
            result.Rows = articles
                .GroupBy(a => a.PublicationYear)
                .OrderByDescending(g => g.Key)
                .Select(g => new Dictionary<string, object?> { ["year"] = g.Key, ["count"] = g.Count() }).ToList();
            return ServiceResult<ReportResultDto>.Ok(result);
        }

        if (code == "RPT-03")
        {
            var uas = (await _readingList.GetAllAsync(ct)).Where(u => MatchMonth(u.AddedAt)).ToList();
            if (catId.HasValue && catId.Value > 0)
            {
                var acs = await _categories.GetArticleCategoriesAsync(ct);
                var ids = acs.Where(ac => ac.CategoryId == catId.Value).Select(ac => ac.ArticleId).ToHashSet();
                uas = uas.Where(u => ids.Contains(u.ArticleId)).ToList();
            }
            if (uas.Count == 0) { result.IsEmpty = true; return ServiceResult<ReportResultDto>.Ok(result); }

            var c1 = uas.Count(u => u.ReadingStatus == ReadingStatus.TO_READ);
            var c2 = uas.Count(u => u.ReadingStatus == ReadingStatus.IN_PROGRESS);
            var c3 = uas.Count(u => u.ReadingStatus == ReadingStatus.COMPLETED);
            result.Metrics["total"] = uas.Count;
            result.Metrics["toRead"] = c1;
            result.Metrics["inProgress"] = c2;
            result.Metrics["completed"] = c3;
            result.Metrics["completionRate"] = Math.Round(c3 * 100m / uas.Count, 0);
            result.Chart = new List<ChartPointDto>
            {
                new() { Label = "TO_READ", Value = c1, Color = "#38BDF8" },
                new() { Label = "IN_PROGRESS", Value = c2, Color = "#F59E0B" },
                new() { Label = "COMPLETED", Value = c3, Color = "#10B981" }
            };
            return ServiceResult<ReportResultDto>.Ok(result);
        }

        if (code == "RPT-04")
        {
            var shs = (await _shares.GetAllAsync(ct)).Where(s => MatchMonth(s.SharedAt)).ToList();
            if (status == "ACTIVE") shs = shs.Where(s => s.IsActive).ToList();
            if (status == "INACTIVE") shs = shs.Where(s => !s.IsActive).ToList();
            if (shs.Count == 0) { result.IsEmpty = true; return ServiceResult<ReportResultDto>.Ok(result); }

            result.Metrics["total"] = shs.Count;
            result.Metrics["active"] = shs.Count(s => s.IsActive);
            result.Metrics["revoked"] = shs.Count(s => !s.IsActive);
            result.Chart = new List<ChartPointDto>
            {
                new() { Label = "CanViewMetadata", Value = shs.Count(s => s.CanViewMetadata) },
                new() { Label = "CanViewArticleFile", Value = shs.Count(s => s.CanViewArticleFile) },
                new() { Label = "CanViewSummary", Value = shs.Count(s => s.CanViewSummary) },
                new() { Label = "CanComment", Value = shs.Count(s => s.CanComment) },
                new() { Label = "CanViewReadingProgress", Value = shs.Count(s => s.CanViewReadingProgress) }
            };
            return ServiceResult<ReportResultDto>.Ok(result);
        }

        if (code == "RPT-05")
        {
            var comms = (await _feedback.GetAllCommentsAsync(ct)).Where(c => MatchMonth(c.CreatedAt)).ToList();
            var revs = (await _feedback.GetAllReviewsAsync(ct)).Where(r => MatchMonth(r.SubmittedAt)).ToList();
            if (comms.Count == 0 && revs.Count == 0) { result.IsEmpty = true; return ServiceResult<ReportResultDto>.Ok(result); }

            var avgRel = revs.Count > 0 ? Math.Round((decimal)revs.Average(r => r.RelevanceScore), 2, MidpointRounding.AwayFromZero) : 0m;
            var avgCla = revs.Count > 0 ? Math.Round((decimal)revs.Average(r => r.ClarityScore), 2, MidpointRounding.AwayFromZero) : 0m;
            var avgMet = revs.Count > 0 ? Math.Round((decimal)revs.Average(r => r.MethodologyScore), 2, MidpointRounding.AwayFromZero) : 0m;

            result.Metrics["totalComments"] = comms.Count;
            result.Metrics["generalComments"] = comms.Count(c => !c.IsSectionSpecific);
            result.Metrics["sectionComments"] = comms.Count(c => c.IsSectionSpecific);
            result.Metrics["totalReviews"] = revs.Count;
            result.Metrics["avgRelevance"] = avgRel;
            result.Metrics["avgClarity"] = avgCla;
            result.Metrics["avgMethodology"] = avgMet;
            result.Chart = new List<ChartPointDto>
            {
                new() { Label = "Relevance", Value = avgRel },
                new() { Label = "Clarity", Value = avgCla },
                new() { Label = "Methodology", Value = avgMet }
            };
            return ServiceResult<ReportResultDto>.Ok(result);
        }

        return ServiceResult<ReportResultDto>.Fail(404, "REPORT_NOT_FOUND", "Unknown report code.");
    }

    // SC-22 | BR-19: Export analytical report (RPT-01..RPT-05) as Excel-safe UTF-8 BOM CSV
    public async Task<ServiceResult<(byte[] Bytes, string FileName)>> ExportReportCsvAsync(
        string reportCode,
        ReportFilterQuery query,
        CancellationToken ct = default)
    {
        var reportRes = await GetReportAsync(reportCode, query, ct);
        if (!reportRes.IsSuccess || reportRes.Data == null)
        {
            return ServiceResult<(byte[] Bytes, string FileName)>.Fail(
                reportRes.StatusCode,
                reportRes.Code,
                reportRes.Message,
                reportRes.FieldErrors);
        }

        var report = reportRes.Data;
        var code = report.ReportCode.ToUpperInvariant();
        var sb = new StringBuilder();

        if (code == "RPT-01")
        {
            sb.AppendLine("FullName,Role,IsActive,CreatedAt");
            if (!report.IsEmpty)
            {
                foreach (var row in report.Rows)
                {
                    sb.AppendLine(string.Join(",",
                        EscapeCsvCell(row.GetValueOrDefault("fullName")),
                        EscapeCsvCell(row.GetValueOrDefault("role")),
                        EscapeCsvCell(row.GetValueOrDefault("isActive")),
                        EscapeCsvCell(row.GetValueOrDefault("createdAt"))));
                }
            }
        }
        else if (code == "RPT-02")
        {
            sb.AppendLine("PublicationYear,ArticleCount");
            if (!report.IsEmpty)
            {
                foreach (var row in report.Rows)
                {
                    sb.AppendLine(string.Join(",",
                        EscapeCsvCell(row.GetValueOrDefault("year")),
                        EscapeCsvCell(row.GetValueOrDefault("count"))));
                }
            }
        }
        else
        {
            sb.AppendLine("Metric,Value");
            if (!report.IsEmpty)
            {
                foreach (var pt in report.Chart)
                {
                    sb.AppendLine(string.Join(",",
                        EscapeCsvCell(pt.Label),
                        EscapeCsvCell(pt.Value.ToString(CultureInfo.InvariantCulture))));
                }
                foreach (var kvp in report.Metrics)
                {
                    sb.AppendLine(string.Join(",",
                        EscapeCsvCell(kvp.Key),
                        EscapeCsvCell(kvp.Value.ToString(CultureInfo.InvariantCulture))));
                }
            }
        }

        var preamble = Encoding.UTF8.GetPreamble();
        var bodyBytes = Encoding.UTF8.GetBytes(sb.ToString());
        var resultBytes = new byte[preamble.Length + bodyBytes.Length];
        Buffer.BlockCopy(preamble, 0, resultBytes, 0, preamble.Length);
        Buffer.BlockCopy(bodyBytes, 0, resultBytes, preamble.Length, bodyBytes.Length);

        var fileName = $"hamkhan-{code}-{DateTime.UtcNow:yyyyMMdd}.csv";
        return ServiceResult<(byte[] Bytes, string FileName)>.Ok((resultBytes, fileName), "REPORT_EXPORTED", "CSV report generated successfully.");
    }

    private static string EscapeCsvCell(object? value)
    {
        var s = value switch
        {
            null => string.Empty,
            IFormattable f => f.ToString(null, CultureInfo.InvariantCulture),
            _ => value.ToString() ?? string.Empty
        };

        // Prevent CSV Formula Injection in spreadsheet apps
        if (s.Length > 0 && (s[0] == '=' || s[0] == '+' || s[0] == '-' || s[0] == '@'))
        {
            s = "'" + s;
        }

        if (s.Contains(',') || s.Contains('"') || s.Contains('\n') || s.Contains('\r'))
        {
            return "\"" + s.Replace("\"", "\"\"") + "\"";
        }
        return s;
    }
}
