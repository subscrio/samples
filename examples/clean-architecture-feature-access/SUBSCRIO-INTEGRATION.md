# Add Subscrio feature access to the Clean Architecture .NET template

This runnable API-only example starts with the official `Clean.Architecture.Solution.Template` 11.0.0 and targets .NET 10. It keeps the feature decision in Application, adds a Subscrio adapter in Infrastructure, and puts the authenticated customer's identity at the Web boundary. `GET /api/TodoLists/export` returns a CSV only when the authenticated customer has the `csv-export` feature.

## Prerequisites

- .NET SDK 10.0.100 or later (see `global.json` for the selected SDK policy)
- An existing Subscrio PostgreSQL or SQL Server database with the Subscrio schema installed
- A configured Subscrio product, feature, plan and customer subscription, as described below

The generated app's own sample data uses SQLite. Subscrio supports PostgreSQL and SQL Server, so this example keeps the two connection strings separate. It does not create a Subscrio database or install the Subscrio schema at application startup.

## Configure the connection

Provide the database connection string through the .NET configuration environment variable. Do not put credentials in a committed `appsettings.json` file.

PowerShell with PostgreSQL:

```powershell
$env:ConnectionStrings__Subscrio = 'Host=localhost;Database=subscrio;Username=app;Password=use-your-secret-store'
$env:Subscrio__DatabaseType = 'PostgreSQL'
```

PowerShell with SQL Server:

```powershell
$env:ConnectionStrings__Subscrio = 'Server=localhost;Database=Subscrio;Integrated Security=true;TrustServerCertificate=true'
$env:Subscrio__DatabaseType = 'SqlServer'
```

Replace the example connection details with values from your existing environment. The sample uses the same string for feature reads that your Subscrio installation uses; it does not manage that database's lifecycle.

## Configure the Subscrio catalog

In Subscrio's administration path, configure:

| Record | Key or value |
| --- | --- |
| Product | `clean-architecture-feature-access` |
| Feature | `csv-export`, type `toggle`, default `false` |
| Plan feature value | Set `csv-export` to `true` on a plan that includes exports |
| Customer | Use the authenticated ASP.NET Identity user ID as the Subscrio customer key |
| Subscription | Attach the customer's active subscription to the plan |

The example uses `IUser.Id`, which is the authenticated identity's stable ID. In a production application, create or map the corresponding Subscrio customer when your account-provisioning workflow creates the application account. Keep payment collection and subscription lifecycle events in that workflow; this feature check only reads the resulting access decision.

## Build, test and run

From this directory:

```bash
dotnet restore
dotnet build --no-restore --configuration Release
dotnet test --no-restore --configuration Release
dotnet run --project ./src/Web
```

The application API documentation is available at `https://localhost:<port>/scalar`. Sign in using the template's Identity API and send the returned bearer token with the export request:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  https://localhost:<port>/api/TodoLists/export \
  --output todo-lists.csv
```

`/api/TodoLists/export` is an authenticated endpoint. Without an active subscription whose plan enables `csv-export`, the Application handler throws the template's `ForbiddenAccessException`; the generated exception handler returns a forbidden response and the export query is never run. Once access is enabled, the same request returns `text/csv`.

## Where the integration lives

- `src/Application/Common/Interfaces/IFeatureAccess.cs` declares the question the use case needs answered.
- `src/Infrastructure/FeatureAccess/SubscrioFeatureAccess.cs` delegates that question to `Subscrio.Core.Subscrio.FeatureChecker`.
- `src/Infrastructure/DependencyInjection.cs` reads the provider and connection string from configuration and registers the SDK and adapter.
- `src/Application/TodoLists/Queries/ExportTodoLists/ExportTodoLists.cs` checks the authenticated customer before it reads or exports application data.
- `src/Web/Endpoints/ExportTodoLists.cs` translates the Application result into an HTTP file response.
- `tests/Application.UnitTests/TodoLists/Queries/ExportTodoListsTests.cs` proves denied or anonymous requests do not query the data or the Subscrio service without a customer identity.

Application remains independent of Infrastructure and the Subscrio SDK. The adapter is replaceable in Application unit tests. A unit test of the decision boundary does not replace an end-to-end test against a configured Subscrio database; run that test only in an environment where you already have an approved Subscrio schema and test customer.

## Original template

The solution was generated from [Clean Architecture](https://github.com/jasontaylordev/CleanArchitecture), template version 11.0.0. Read its [getting started guide](https://cleanarchitecture.jasontaylor.dev/docs/getting-started/) for template options and application structure.
