# .NET MAUI feature access with an ASP.NET Core API

This sample puts the paid-feature decision on a trusted ASP.NET Core API. The .NET MAUI app stores a short-lived access token using MAUI SecureStorage and sends it as a bearer token. The API validates that token, derives the customer key from the verified sub claim, and uses Subscrio to resolve feature access and a numeric saved-report allowance.

The mobile app never receives a Subscrio connection string or makes the feature decision itself. It can show a sign-in or upgrade state, but it cannot grant access.

## Requirements

- .NET 10 SDK and the MAUI workload for the target you build.
- An existing Subscrio database and existing catalog. This sample does not create a database, install schema, or run a migration.
- An OpenID Connect authority that issues access tokens for the API audience. Configure signature, issuer, audience, and expiry validation through the authority and audience settings. Do not create production tokens in the app.
- The maui-demo product with report-export set to true and saved-report-limit set to a non-negative integer. The checker resolves the customer's plan value and any configured individual override.

## Verify the runnable checks

~~~
dotnet test .\tests\SubscrioMaui.Api.Tests.csproj
dotnet build .\client\SubscrioMaui.Client.csproj --framework net10.0-windows10.0.19041.0
~~~

The tests use a fake feature reader and an in-memory report store. They cover missing identity, denied feature access, a numeric limit, a customer-specific override, a missing limit, and a feature-service failure. They do not connect to Subscrio or an identity provider.

## Run the API against your existing services

Set the API authority and audience, an existing Subscrio product key, and an existing database connection string in local user secrets or environment variables. For example, in PowerShell:

~~~
$env:Authentication__Authority = "https://identity.example/"
$env:Authentication__Audience = "reports-api"
$env:Subscrio__ProductKey = "maui-demo"
$env:ConnectionStrings__Subscrio = "<existing Subscrio database connection string>"
dotnet run --project .\api\SubscrioMaui.Api.csproj
~~~

Use the correct authority, audience, product key, and database already configured for your application. Do not put a Subscrio connection string in the MAUI project.

## Connect the MAUI sign-in flow

The client has a SecureAccessTokenStore and a bearer DelegatingHandler. After your documented identity-provider flow returns an API access token, store it through the injected interface:

~~~
await tokenStore.SaveAfterSignInAsync(authenticationResult.AccessToken);
~~~

Then the registered ReportsApi sends Authorization: Bearer to POST /api/reports. For Microsoft Entra ID, follow Microsoft's current .NET MAUI MSAL guide for registration, redirect URIs, token acquisition and broker configuration. MSAL owns its authentication cache; do not substitute an ID token for an API access token.

## What the API enforces

The request contains a report title only. It does not contain a customer ID, plan, or feature value. The API uses the validated sub claim, checks report-export, resolves saved-report-limit, then attempts to create the report. A missing identity is rejected; a denied feature returns 403; an exhausted limit returns 409; an entitlement-service failure returns 500. None of these paths turn a dependency failure into access.

The in-memory ReportStore lock makes the sample's check-and-create operation atomic inside one process. A real multi-instance app must enforce quota and insertion in a shared database transaction or atomic reservation. The client UI is not the security boundary.

## Scope

The API project compiles against Subscrio.Core 0.5.1. The tests prove the application access policy with a fake feature reader. They do not exercise a live OIDC authority, a real Subscrio database, production storage, or a packaged Android/iOS app.