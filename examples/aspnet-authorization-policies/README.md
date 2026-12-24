# ASP.NET Core feature policies with Subscrio

This .NET 10 API uses a named authorization policy for report export. The handler asks Subscrio about the authenticated subject and the endpoint separately checks a numeric batch limit. The application must map its verified identity to a stable Subscrio customer key. This sample assumes the identity provider's subject is that key.

Run the policy checks without a database or identity provider:

~~~powershell
dotnet run -- --verify
~~~

These checks use a fake feature reader. They do not verify JWT validation, the database, or actual Subscrio overrides. The override case represents the value the real reader would return.

For a real API, configure an existing OpenID Connect authority, API audience, PostgreSQL Subscrio database with installed schema, and a product with the toggle report-export and numeric export-batch-limit. Configure an active customer subscription and optional override in that catalog. Set these environment variables before running:

~~~powershell
$env:Authentication__Authority = "https://identity.example/"
$env:Authentication__Audience = "reports-api"
$env:ConnectionStrings__Subscrio = "<existing connection string>"
$env:Subscrio__ProductKey = "reports"
dotnet run
~~~

Send a valid access token for the configured audience to POST /reports/export with JSON {"count":3}. The policy checks feature access before the endpoint executes. The endpoint checks the per-request batch size. Replace the demonstration response with the actual export operation after enforcing any additional resource permissions. Configure authentication and secrets for your own environment. This sample does not create or migrate a database.

