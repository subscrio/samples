# Retire a C# subscription add-on without removing existing access

`ArchiveAddonAsync` stops new subscriptions from attaching an add-on. Existing subscriptions keep the add-on's feature value until you explicitly call `DetachAddonAsync`.

This .NET 10 example shows a plan that grants one scanning lane and an add-on that contributes two lanes per unit. The customer has two units, so Subscrio's customer-level feature check returns five. The sample demonstrates archive, new-attachment rejection, explicit detach, and the protection against deleting an add-on that still has attachment history.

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
Existing venue before retirement: 5
Existing venue after retirement: 5
New purchase rejected: true
New venue allowance: 1
After explicit detachment: 1
Delete with history rejected: true
PASS: CurtainPass behavior verified.
```

The program asserts these results and exits with an error if one differs. Archiving leaves the existing venue at five lanes and blocks the attempted new attachment. Explicitly detaching the existing purchase removes its four-lane contribution, leaving the plan's one lane. Deletion is rejected while attachment history exists.

## Responsibilities

The sample demonstrates how Subscrio calculates feature access from the plan and attached add-ons. Creating a billing cycle or subscription does not collect payment. Your application remains responsible for the payment-provider integration, the policy for ending a customer's access, and any refund or proration decisions.
