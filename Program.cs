using System.Text.Json;
using System.Text.Json.Serialization;
using Hamkhan.Contracts;
using Hamkhan.Data;
using Hamkhan.Data.Interfaces;
using Hamkhan.Data.Repositories;
using Hamkhan.Middleware;
using Hamkhan.Security;
using Hamkhan.Services.Implementations;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllersWithViews()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var fieldErrors = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
        foreach (var kvp in context.ModelState)
        {
            if (kvp.Value?.Errors.Count > 0)
            {
                var key = string.IsNullOrWhiteSpace(kvp.Key) ? "request" : kvp.Key;
                fieldErrors[key] = kvp.Value.Errors
                    .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "INVALID_VALUE" : e.ErrorMessage)
                    .ToList();
            }
        }

        var payload = ApiResponse<object>.Fail(
            "VALIDATION_ERROR",
            "One or more request fields are invalid.",
            context.HttpContext.TraceIdentifier,
            fieldErrors);

        return new BadRequestObjectResult(payload);
    };
});

// Phase 3 Data Layer (Thread-safe JSON Store + Demo Password Store + Audit Log Store)
builder.Services.AddSingleton<IHamkhanDataStore, JsonDataStore>();
builder.Services.AddSingleton<DemoPasswordStore>();
builder.Services.AddSingleton<IAuditLogStore, AuditLogStore>();
builder.Services.AddSingleton<IFileStorageService, FileStorageService>();

// Validators
builder.Services.AddSingleton<AuthValidator>();
builder.Services.AddSingleton<ArticleValidator>();
builder.Services.AddSingleton<ReadingListValidator>();
builder.Services.AddSingleton<ShareValidator>();
builder.Services.AddSingleton<FeedbackValidator>();
builder.Services.AddSingleton<CategoryValidator>();
builder.Services.AddSingleton<AttachmentValidator>();

// Security / User Context (Phase 3 Pre-Identity Session Simulation)
builder.Services.AddScoped<ICurrentUserContext, CurrentUserContext>();

// Repositories
builder.Services.AddScoped<IUserRepository, JsonUserRepository>();
builder.Services.AddScoped<ICategoryRepository, JsonCategoryRepository>();
builder.Services.AddScoped<IArticleRepository, JsonArticleRepository>();
builder.Services.AddScoped<IReadingListRepository, JsonReadingListRepository>();
builder.Services.AddScoped<IShareRepository, JsonShareRepository>();
builder.Services.AddScoped<IFeedbackRepository, JsonFeedbackRepository>();
builder.Services.AddScoped<IAttachmentRepository, JsonAttachmentRepository>();
builder.Services.AddScoped<INotificationRepository, JsonNotificationRepository>();

// Business Services
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IArticleService, ArticleService>();
builder.Services.AddScoped<IReadingListService, ReadingListService>();
builder.Services.AddScoped<ISummaryNoteService, SummaryNoteService>();
builder.Services.AddScoped<IShareService, ShareService>();
builder.Services.AddScoped<IFeedbackService, FeedbackService>();
builder.Services.AddScoped<IAttachmentService, AttachmentService>();
builder.Services.AddScoped<IAdminService, AdminService>();

var app = builder.Build();

// Initialize runtime JSON store and seeded PDF placeholders on startup
using (var scope = app.Services.CreateScope())
{
    var store = scope.ServiceProvider.GetRequiredService<IHamkhanDataStore>();
    await store.InitializeAsync();
}

// Middleware Pipeline (Exact Order)
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();
app.UseMiddleware<SecurityHeadersMiddleware>();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseStaticFiles();
app.UseRouting();
app.UseMiddleware<UserContextMiddleware>();

app.MapControllers();
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
