using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Subscrio.Core.Config;
using Subscrio.Core.DependencyInjection;
using Subscrio.Core.Domain.ValueObjects;
using SubscrioInstance = Subscrio.Core.Subscrio;
using SubscrioMaui.Api;

var builder = WebApplication.CreateBuilder(args);
var authority = builder.Configuration["Authentication:Authority"]
    ?? throw new InvalidOperationException("Set Authentication:Authority to your OpenID Connect authority.");
var audience = builder.Configuration["Authentication:Audience"]
    ?? throw new InvalidOperationException("Set Authentication:Audience to the API audience.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = authority;
        options.Audience = audience;
        options.MapInboundClaims = false;
    });
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();

var connectionString = builder.Configuration.GetConnectionString("Subscrio")
    ?? throw new InvalidOperationException("Set ConnectionStrings:Subscrio to an existing Subscrio database.");
var productKey = builder.Configuration["Subscrio:ProductKey"]
    ?? throw new InvalidOperationException("Set Subscrio:ProductKey to a product configured in the existing catalog.");

builder.Services.AddSubscrio(new SubscrioConfig
{
    Database = new DatabaseConfig
    {
        ConnectionString = connectionString,
        DatabaseType = DatabaseType.PostgreSQL
    }
});
builder.Services.AddSingleton<IFeatureAccess>(services =>
    new SubscrioFeatureAccess(services.GetRequiredService<SubscrioInstance>(), productKey));
builder.Services.AddSingleton<ReportStore>();
builder.Services.AddSingleton<ReportWorkflow>();

var app = builder.Build();
app.UseExceptionHandler(errorApp => errorApp.Run(context => Results.Problem(statusCode: 500).ExecuteAsync(context)));
app.UseAuthentication();
app.UseAuthorization();

app.MapPost("/api/reports", [Authorize] async (
    CreateReportRequest request,
    ClaimsPrincipal principal,
    ReportWorkflow workflow,
    CancellationToken cancellationToken) =>
{
    var result = await workflow.CreateAsync(principal, request.Title, cancellationToken);
    return result.Status switch
    {
        CreateReportStatus.Unauthenticated => Results.Unauthorized(),
        CreateReportStatus.FeatureDenied => Results.Json(new { error = "report_export_not_included" }, statusCode: 403),
        CreateReportStatus.LimitReached => Results.Json(new { error = "saved_report_limit_reached", result.Allowance }, statusCode: 409),
        CreateReportStatus.Created => Results.Ok(new { result.SavedReports, result.Allowance }),
        _ => Results.Problem()
    };
});

app.Run();

public partial class Program;
