using Microsoft.Extensions.DependencyInjection;
using Subscrio.Core.Config;
using Subscrio.Core.DependencyInjection;
using Subscrio.Core.Domain.ValueObjects;
using SubscrioInstance = Subscrio.Core.Subscrio;
namespace LambdaFeatureAccess;

[Amazon.Lambda.Annotations.LambdaStartup]
public class Startup
{
    public void ConfigureServices(IServiceCollection services)
    {
        static string Required(string name) => Environment.GetEnvironmentVariable(name)
            ?? throw new InvalidOperationException($"Set {name}.");
        var product = Required("SUBSCRIO_PRODUCT");
        services.AddSubscrio(new SubscrioConfig
        {
            Database = new DatabaseConfig
            {
                ConnectionString = Required("SUBSCRIO_CONNECTION"),
                DatabaseType = DatabaseType.PostgreSQL
            }
        });
        services.AddScoped<IFeatureAccess>(sp => new SubscrioAccess(sp.GetRequiredService<SubscrioInstance>(), product));
        services.AddScoped<FeaturePolicy>();
        services.AddSingleton(_ => new TokenIdentity(
            Required("TOKEN_SIGNING_KEY_BASE64"), Required("TOKEN_ISSUER"), Required("TOKEN_AUDIENCE")));
    }
}
