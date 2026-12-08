# Test subscription access at expiration boundaries in C#

Subscrio resolves whether a customer can use a feature from the customer's eligible subscriptions. The exact expiration instant matters: a check one millisecond before the deadline can pass, while a check at the deadline must fail. This sample fixes the clock and verifies both sides of that boundary in C#.

It also reads the feature value configured directly on the expired subscription. That value can remain `true`; it is not a customer-level decision about current access.

This sample targets .NET 10 and pins Subscrio.Core 0.5.1. It uses SQL Server Express LocalDB for a disposable database. The program checks access decisions only. It does not generate reports, test report persistence, collect payment, or process billing-provider webhooks.

## Prerequisites

Windows, .NET SDK 10.0.302, and SQL Server Express LocalDB. Install LocalDB through the SQL Server Express installer, then start MSSQLLocalDB. The sample uses Windows integrated authentication; no SQL login or password is required.

Connection template: `Server=(localdb)\MSSQLLocalDB;Database=SubscrioBlog_<generated identifier>;Integrated Security=true;TrustServerCertificate=true`. The database name is generated for each run.

Dependency: Subscrio.Core 0.5.1, pinned in the project and lock file.

## Run

```powershell
sqllocaldb start MSSQLLocalDB
dotnet restore --locked-mode
dotnet run --no-restore
```


## Expected output

```text
One millisecond before expiration: True
At expiration: False
One millisecond after expiration: False
Configured subscription value: True
PASS: customer access ends at the configured expiration time.
```

The customer-level check changes from true to false exactly at expiration. The subscription-level getter still returns true because it reads the configured value on that subscription; it does not evaluate whether the customer is currently eligible to use the feature. Use the customer-level check at the point where the application admits the protected operation.

## Reruns and responsibilities

Every run creates a uniquely named disposable database. Cleanup validates the generated name before dropping that database after the client closes. Run the same command again to repeat the checks without catalog collisions. Assertions terminate the process on an incorrect result.

The sample teaches entitlement state and the access decision shown above. Creating a billing cycle or subscription does not collect payment. Report storage and payment-provider integration remain application responsibilities.
