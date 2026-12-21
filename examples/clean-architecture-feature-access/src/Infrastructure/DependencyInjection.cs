using clean_architecture_feature_access.Application.Common.Interfaces;
using clean_architecture_feature_access.Infrastructure.Data;
using clean_architecture_feature_access.Infrastructure.Data.Interceptors;
using clean_architecture_feature_access.Infrastructure.Identity;
using clean_architecture_feature_access.Infrastructure.FeatureAccess;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Subscrio.Core.Config;
using Subscrio.Core.DependencyInjection;
using Subscrio.Core.Domain.ValueObjects;

namespace Microsoft.Extensions.DependencyInjection;

public static class DependencyInjection
{
    public static void AddInfrastructureServices(this IHostApplicationBuilder builder)
    {
        var connectionString = builder.Configuration.GetConnectionString(Services.Database);
        Guard.Against.Null(connectionString, message: $"Connection string '{Services.Database}' not found.");

        builder.Services.AddScoped<ISaveChangesInterceptor, AuditableEntityInterceptor>();
        builder.Services.AddScoped<ISaveChangesInterceptor, DispatchDomainEventsInterceptor>();

        builder.Services.AddDbContext<ApplicationDbContext>((sp, options) =>
        {
            options.AddInterceptors(sp.GetServices<ISaveChangesInterceptor>());
            options.UseSqlite(connectionString);
            options.ConfigureWarnings(warnings => warnings.Ignore(RelationalEventId.PendingModelChangesWarning));
        });


        builder.Services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<ApplicationDbContext>());

        builder.Services.AddScoped<ApplicationDbContextInitialiser>();

        builder.Services.AddAuthentication()
            .AddBearerToken(IdentityConstants.BearerScheme);

        builder.Services.AddAuthorizationBuilder();

        builder.Services
            .AddIdentityCore<ApplicationUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddApiEndpoints();

        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddTransient<IIdentityService, IdentityService>();

        var subscrioConnectionString = builder.Configuration.GetConnectionString("Subscrio");
        Guard.Against.NullOrWhiteSpace(
            subscrioConnectionString,
            message: "Connection string 'Subscrio' is required for customer feature checks.");

        var databaseTypeName = builder.Configuration["Subscrio:DatabaseType"] ?? "PostgreSQL";
        if (!Enum.TryParse<DatabaseType>(databaseTypeName, ignoreCase: true, out var databaseType))
        {
            throw new InvalidOperationException(
                "Subscrio:DatabaseType must be PostgreSQL or SqlServer.");
        }

        builder.Services.AddSubscrio(new SubscrioConfig
        {
            Database = new DatabaseConfig
            {
                ConnectionString = subscrioConnectionString,
                DatabaseType = databaseType
            }
        });
        builder.Services.AddScoped<IFeatureAccess, SubscrioFeatureAccess>();
    }
}
