using System.Net;
using AspireSubscrio.Api;
using Subscrio.Core.Config;
using Subscrio.Core.DependencyInjection;
using Subscrio.Core.Domain.ValueObjects;
using SubscrioInstance = Subscrio.Core.Subscrio;

var verify = args.Contains("--verify", StringComparer.Ordinal);
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args.Where(arg => !string.Equals(arg, "--verify", StringComparison.Ordinal)).ToArray(),
    EnvironmentName = verify ? Environments.Development : null
});

if (!builder.Environment.IsDevelopment())
    throw new InvalidOperationException("The fixed-customer sample routes require Development mode.");

var connectionString = builder.Configuration.GetConnectionString("subscrio");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("Configure the Aspire AppHost connection string named 'subscrio'.");

builder.AddServiceDefaults();
builder.Services.AddSubscrio(new SubscrioConfig
{
    Database = new DatabaseConfig
    {
        ConnectionString = connectionString,
        DatabaseType = DatabaseType.PostgreSQL
    }
});
builder.Services.AddProblemDetails();
builder.Services.AddSingleton<ReportStore>();
builder.WebHost.UseUrls(verify ? "http://127.0.0.1:0" : "http://127.0.0.1:5077");
builder.Logging.SetMinimumLevel(Microsoft.Extensions.Logging.LogLevel.Warning);

var app = builder.Build();
app.UseExceptionHandler();

using (var scope = app.Services.CreateScope())
{
    var subscrio = scope.ServiceProvider.GetRequiredService<SubscrioInstance>();
    if (await subscrio.VerifySchemaAsync() is null)
        await subscrio.InstallSchemaAsync();
    await Catalog.SeedAsync(subscrio);
}

app.MapGet("/api/reports/{customerKey}/export", async (
    string customerKey,
    SubscrioInstance subscrio,
    ReportStore reports) =>
{
    if (!Catalog.DemoCustomers.Contains(customerKey, StringComparer.Ordinal))
        return Results.NotFound(new { error = "demo_customer_not_found" });

    var exportEnabled = await subscrio.FeatureChecker.IsEnabledForCustomerAsync(
        customerKey, Catalog.ProductKey, Catalog.ExportFeatureKey);
    if (!exportEnabled)
        return Results.Json(new { error = "scheduled_exports_not_included" }, statusCode: 403);

    var allowance = await subscrio.FeatureChecker.GetValueForCustomerAsync<int>(
        customerKey, Catalog.ProductKey, Catalog.SavedReportFeatureKey, 0);
    if (allowance <= 0)
        return Results.Json(new { error = "saved_report_allowance_missing" }, statusCode: 403);

    var result = reports.TryCreate(customerKey, allowance);
    if (result is null)
        return Results.Json(new { error = "saved_report_limit_reached", allowance }, statusCode: 409);

    return Results.Ok(new
    {
        message = "A sample report was created.",
        customerKey,
        savedReports = result.Value,
        allowance
    });
}).WithName("CreateSampleReport");

app.MapDefaultEndpoints();

if (verify)
{
    await app.StartAsync();
    await SelfCheck.RunAsync(app.Urls.Single());
    await app.StopAsync();
}
else
{
    await app.RunAsync();
}

static class SelfCheck
{
    public static async Task RunAsync(string address)
    {
        using var client = new HttpClient { BaseAddress = new Uri(address) };
        await ExpectAsync(client, "starter-customer", HttpStatusCode.Forbidden, "scheduled_exports_not_included");
        await ExpectAsync(client, "no-plan-customer", HttpStatusCode.Forbidden, "scheduled_exports_not_included");
        await ExpectAsync(client, "missing-customer", HttpStatusCode.NotFound, "demo_customer_not_found");

        for (var report = 1; report <= 25; report++)
            await ExpectAsync(client, "team-customer", HttpStatusCode.OK, $"\"savedReports\":{report}");

        await ExpectAsync(client, "team-customer", HttpStatusCode.Conflict, "saved_report_limit_reached");
        Console.WriteLine("All feature, customer override, and saved-report limit checks passed.");
    }

    private static async Task ExpectAsync(
        HttpClient client, string customerKey, HttpStatusCode expectedStatus, string expectedText)
    {
        using var response = await client.GetAsync($"/api/reports/{customerKey}/export");
        var body = await response.Content.ReadAsStringAsync();
        if (response.StatusCode != expectedStatus || !body.Contains(expectedText, StringComparison.Ordinal))
            throw new InvalidOperationException(
                $"{customerKey}: expected {(int)expectedStatus} and '{expectedText}', got {(int)response.StatusCode}: {body}");
        Console.WriteLine($"PASS {customerKey}: HTTP {(int)response.StatusCode}");
    }
}
