using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Subscrio.Core.Config;
using Subscrio.Core.DependencyInjection;
using Subscrio.Core.Domain.ValueObjects;
using SubscrioInstance = Subscrio.Core.Subscrio;

var verify = args.Contains("--verify");
var builder = WebApplication.CreateBuilder(args.Where(a => a != "--verify").ToArray());

if (verify)
{
    builder.Services.AddSingleton<IFeatureAccess, VerificationAccess>();
}
else
{
    var authority = builder.Configuration["Authentication:Authority"]
        ?? throw new InvalidOperationException("Set Authentication:Authority.");
    var audience = builder.Configuration["Authentication:Audience"]
        ?? throw new InvalidOperationException("Set Authentication:Audience.");
    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.Authority = authority;
            options.Audience = audience;
            options.MapInboundClaims = false;
        });

    var connection = builder.Configuration.GetConnectionString("Subscrio")
        ?? throw new InvalidOperationException("Set ConnectionStrings:Subscrio.");
    var product = builder.Configuration["Subscrio:ProductKey"]
        ?? throw new InvalidOperationException("Set Subscrio:ProductKey.");
    builder.Services.AddSubscrio(new SubscrioConfig
    {
        Database = new DatabaseConfig { ConnectionString = connection, DatabaseType = DatabaseType.PostgreSQL }
    });
    builder.Services.AddScoped<IFeatureAccess>(services =>
        new SubscrioFeatureAccess(services.GetRequiredService<SubscrioInstance>(), product));
}

builder.Services.AddScoped<IAuthorizationHandler, FeatureHandler>();
builder.Services.AddAuthorizationBuilder().AddPolicy("ExportReports", policy =>
    policy.RequireAuthenticatedUser().AddRequirements(new FeatureRequirement("report-export")));

var app = builder.Build();
if (verify)
{
    using var scope = app.Services.CreateScope();
    var authorization = scope.ServiceProvider.GetRequiredService<IAuthorizationService>();
    foreach (var (customer, expected) in new[] { ("pro", true), ("basic", false), ("override", true), ("", false) })
    {
        var identity = new ClaimsIdentity(
            customer.Length == 0 ? Array.Empty<Claim>() : new[] { new Claim("sub", customer) }, "test");
        var result = await authorization.AuthorizeAsync(new ClaimsPrincipal(identity), null, "ExportReports");
        if (result.Succeeded != expected) throw new Exception($"Unexpected policy result for '{customer}'.");
    }
    var anonymous = await authorization.AuthorizeAsync(new ClaimsPrincipal(), null, "ExportReports");
    if (anonymous.Succeeded) throw new Exception("Anonymous request was allowed.");
    Console.WriteLine("Policy verification passed for allowed, denied, override, missing identity and anonymous.");
    return;
}

app.UseAuthentication();
app.UseAuthorization();
app.MapPost("/reports/export", async (ExportRequest request, ClaimsPrincipal user, IFeatureAccess access) =>
{
    if (request.Count <= 0) return Results.BadRequest();
    var customer = user.FindFirst("sub")!.Value;
    var limit = await access.GetLimitAsync(customer, "export-batch-limit");
    if (request.Count > limit)
        return Results.Json(new { error = "export_limit_exceeded", limit }, statusCode: 409);
    return Results.Ok(new { accepted = request.Count });
}).RequireAuthorization("ExportReports");

await app.RunAsync();

public sealed record ExportRequest(int Count);

public sealed class VerificationAccess : IFeatureAccess
{
    public Task<bool> IsEnabledAsync(string customer, string feature) =>
        Task.FromResult(feature == "report-export" && customer is "pro" or "override");
    public Task<int> GetLimitAsync(string customer, string feature) => Task.FromResult(10);
}
