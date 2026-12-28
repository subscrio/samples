# AWS Lambda Annotations feature access

A .NET 10 HTTP API Lambda handler verifies a signed bearer token, reads the customer's Subscrio export toggle and numeric batch limit, and rejects requests that exceed either permission. The token subject represents the customer key in this demonstration. For a multi-tenant application, resolve the user's authorized organization membership on the server.

## Build and check

~~~powershell
dotnet build
dotnet run --project checks/Checks.csproj
~~~

The checks invoke the handler with signed and forged test tokens and a fake feature reader. They cover missing identity, denied access, a permitted batch, an exceeded limit, a customer override and invalid input. The build also generates the SAM handler and HTTP API event in serverless.template.

## Connect Subscrio

Set SUBSCRIO_CONNECTION to the connection string for an existing PostgreSQL database with the Subscrio schema. Set SUBSCRIO_PRODUCT to the product key. Configure the report-export toggle and export-batch-limit integer feature on the customer's subscription, including an override if needed.

Set TOKEN_SIGNING_KEY_BASE64, TOKEN_ISSUER and TOKEN_AUDIENCE to trusted issuer settings. The sample validates HS256 tokens with a server-held key of at least 32 bytes. Use your identity provider's supported validation approach in production and keep secrets in protected configuration. Never use the test keys as production credentials.

POST /reports/export?count=3 with an Authorization: Bearer token. The handler returns 401 for invalid identity, 400 for invalid count, 403 when export is disabled, 409 when the batch exceeds the limit and 200 for an allowed request. It returns a decision only. Add resource ownership checks and the actual export operation in your application. The limit is per request and does not reserve shared usage.

The generated SAM template is a starting point. Configure secure environment settings, database networking and permissions before deploying. No AWS deployment is required for the checks.
