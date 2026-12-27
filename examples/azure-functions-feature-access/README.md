# Azure Functions feature access with Subscrio

This .NET 10 isolated-worker example checks a signed bearer token and a customer's Subscrio feature values before an HTTP function runs. The two routes demonstrate a boolean feature and a numeric per-request batch limit. The token subject is assumed to be the stable customer key. Resolve authorized organization membership separately if your identity model differs.

## Verify locally

Install .NET 10 and Azure Functions Core Tools v4. Build and run the policy checks without a database:

~~~powershell
dotnet build
dotnet bin/Debug/net10.0/FunctionsFeatureAccess.dll --verify
~~~

For HTTP checks, set these test-only values in a PowerShell session. They enable the fake reader only in Development. Never use this signing key or fake mode in a deployed environment.

~~~powershell
$env:FUNCTIONS_WORKER_RUNTIME = 'dotnet-isolated'
$env:AZURE_FUNCTIONS_ENVIRONMENT = 'Development'
$env:SUBSCRIO_VERIFY_FAKE = '1'
$env:TokenSigningKeyBase64 = [Convert]::ToBase64String([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes('subscrio-functions-local-test-only')))
$env:TokenIssuer = 'local.test'
$env:TokenAudience = 'functions-test'
Push-Location bin/Debug/net10.0
func start --no-build --port 18976
~~~

In another terminal, run `python verify-http.py` from this sample directory. It checks missing, wrong-issuer and expired tokens, denied and allowed customers, a batch limit and a simulated override. Stop the host with Ctrl+C and run `Pop-Location` in the first terminal. The HTTP-only host may report missing AzureWebJobsStorage health while these routes still work. Configure your existing Functions storage connection if your host requires it. This sample does not provision storage or a database.

## Connect the real reader

Remove `SUBSCRIO_VERIFY_FAKE` and configure `SubscrioConnection` with an existing PostgreSQL connection string, `SubscrioProduct` with the product key, and `TokenSigningKeyBase64`, `TokenIssuer` and `TokenAudience` with your identity provider's trusted validation settings. The sample validates HS256 tokens using a server-held key. Use your provider's supported validation middleware or public-key validation when it uses asymmetric signing. Keep all secrets in the function application's protected settings.

Install the Subscrio schema through your normal deployment process. Configure the product's `report-export` toggle and `export-batch-limit` numeric feature, a customer subscription, and an optional subscription override. The adapter reads those values from Subscrio. The function returns a demonstration response; perform the actual export and enforce resource ownership in your application.

The HTTP trigger is anonymous at the Functions host level because the middleware validates the bearer token. Every protected function must be included in the middleware predicate. A function key alone does not identify a customer. A lookup failure propagates before the function executes. The batch limit applies to one request and does not reserve shared usage across concurrent requests.

The local HTTP checks use fake feature values. They do not verify a live identity provider, database or deployed Azure environment.
