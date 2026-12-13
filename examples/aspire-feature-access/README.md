# Add feature access to a .NET Aspire starter app

Companion article: [Control paid features in a .NET Aspire app with Subscrio](https://subscrio.com/blog/control-paid-features-dotnet-aspire-subscrio/).

This sample adds server-side Subscrio checks to the official C# Aspire starter. It shows one boolean capability, a numeric saved-report limit, a customer-specific limit override, and a Blazor page that calls the protected API. The page's customer selector is a development fixture, not authentication.

## Requirements

- .NET SDK 10.0.403 or newer in the 10.0 feature band
- Aspire CLI 17.0.1
- An existing PostgreSQL database dedicated to development or testing
- Network access for the first NuGet restore

The AppHost reads a connection string named `subscrio` and passes it to the API. It does not provision a database. The sample uses `Subscrio.Core` 0.5.1 and installs Subscrio's schema into the database you configure. The sample creates the `aspiredesk` catalog keys and three sample customers. Use a database dedicated to this sample; the records remain after the process exits.

## Configure and run the distributed app

Install the Aspire CLI and restore the sample:

```powershell
dotnet tool install --global Aspire.Cli --version 17.0.1
dotnet restore AspireSubscrio.sln --locked-mode --source https://api.nuget.org/v3/index.json
```

Set `ConnectionStrings__subscrio` to an existing PostgreSQL development database dedicated to this sample, then start the distributed app:

```powershell
$env:ConnectionStrings__subscrio = 'Host=localhost;Port=5432;Database=subscrio_sample;Username=YOUR_USER;Password=YOUR_PASSWORD'
aspire run
```

Open the Blazor frontend shown in the Aspire dashboard. Try each sample account. Starter and no-subscription accounts receive a denial. The Team account can create up to 25 reports because its subscription has a customer-specific override; the Team plan default remains 10.

To run the API checks directly against the configured database:

```powershell
$env:ConnectionStrings__subscrio = 'Host=localhost;Port=5432;Database=subscrio_sample;Username=YOUR_USER;Password=YOUR_PASSWORD'
dotnet run --no-build --no-launch-profile --project AspireSubscrio.ApiService -- --verify
```

The verification checks denied access, a missing customer, the Team override, the report limit, and the request after the limit is reached. It writes the sample catalog to the configured database and keeps those sample records so the Aspire app can use them afterward. Run it only against a development or test database that you have set aside for this sample.

## What the sample demonstrates

- `AspireSubscrio.AppHost/AppHost.cs` connects the API and Blazor app, and passes the named database connection through Aspire.
- `AspireSubscrio.ApiService/Catalog.cs` defines the product, toggle, numeric value, plans, billing cycles, customers, subscriptions, and the Team override.
- `AspireSubscrio.ApiService/Program.cs` resolves the feature and limit on the server before the report action runs.
- `AspireSubscrio.ApiService/ReportStore.cs` owns sample report creation and count state. It does not represent a durable application data store.
- `AspireSubscrio.Web/Components/Pages/Home.razor` demonstrates a helpful UI, while the API remains the enforcement point.

The fixed routes and identities are guarded by Development mode. A deployed application must derive the customer key from authenticated, server-side membership data. It must also replace the in-memory report store with its own persistence and define its billing-event synchronization. Subscrio supplies feature values; it does not collect payment, authenticate a user, or create reports.

## Verification performed

Generated from Microsoft's Aspire `aspire-starter` template with Aspire CLI 17.0.1. Verified on December 13, 2026 with .NET SDK 10.0.403, `Subscrio.Core` 0.5.1, and PostgreSQL 17. `dotnet build AspireSubscrio.sln --no-restore` completed with zero warnings. `dotnet run --no-build --no-launch-profile --project AspireSubscrio.ApiService -- --verify` passed the real HTTP checks against the existing local development database. Restore also passed `dotnet list AspireSubscrio.sln package --vulnerable --include-transitive` after pinning `System.Security.Cryptography.Pkcs` to patched version 9.0.21.

