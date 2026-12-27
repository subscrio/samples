using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Hosting;
using Microsoft.Azure.Functions.Worker.Builder;
using Microsoft.Extensions.DependencyInjection;
using Subscrio.Core.Config;
using Subscrio.Core.DependencyInjection;
using Subscrio.Core.Domain.ValueObjects;
using SubscrioInstance = Subscrio.Core.Subscrio;

if (args.Contains("--verify"))
{
    await PolicyChecks.RunAsync();
    return;
}

var builder = FunctionsApplication.CreateBuilder(args);
var localVerification = Environment.GetEnvironmentVariable("SUBSCRIO_VERIFY_FAKE") == "1"
    && Environment.GetEnvironmentVariable("AZURE_FUNCTIONS_ENVIRONMENT") == "Development";
if (localVerification)
{
    builder.Services.AddScoped<IFeatureAccess, VerificationAccess>();
}
else
{
    var connection = builder.Configuration["SubscrioConnection"]
        ?? throw new InvalidOperationException("Set SubscrioConnection.");
    var product = builder.Configuration["SubscrioProduct"]
        ?? throw new InvalidOperationException("Set SubscrioProduct.");
    builder.Services.AddSubscrio(new SubscrioConfig
    {
        Database = new DatabaseConfig { ConnectionString = connection, DatabaseType = DatabaseType.PostgreSQL }
    });
    builder.Services.AddScoped<IFeatureAccess>(sp => new SubscrioAccess(sp.GetRequiredService<SubscrioInstance>(), product));
}
builder.Services.AddSingleton<TokenIdentity>();
builder.UseWhen<FeatureMiddleware>(context =>
    context.FunctionDefinition.Name is "ExportReport" or "ExportBatch");
builder.Build().Run();

