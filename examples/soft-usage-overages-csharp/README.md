# Track soft usage overages in C#

Subscrio can record feature usage above an included allowance while continuing to require an eligible subscription. This executable example checks that distinction with a daily count meter.

LotTrace is a fictional application for checking food-lot records. Its example agreement includes 1,000 checks per UTC day and permits overage. The sample records check 1,001, verifies its overage flag, repeats its idempotency key, expires the agreement, and checks a new UTC day.

## Run the checks

Use Windows, the .NET 10 SDK, and an existing SQL Server Express LocalDB `MSSQLLocalDB` instance. The sample uses Windows authentication. It creates and removes a uniquely named disposable SQL Server database; it does not use PostgreSQL or your application's database.

```powershell
git clone https://github.com/subscrio/samples.git
cd samples/examples/soft-usage-overages-csharp
dotnet restore --locked-mode
dotnet run --no-restore
```

Subscrio.Core 0.5.1 and the resolved dependency graph are pinned in the project and lock file. A direct System.Security.Cryptography.Pkcs 10.0.16 reference replaces the vulnerable transitive version. `SUBSCRIO_SAMPLE_SQLSERVER` can select another existing SQL Server instance with Windows authentication and permission to create the sample database.

## Verified contract

| Operation | Expected result |
| --- | --- |
| Record 1,000 distinct checks | Consumed 1,000; remaining zero; no overage for requested usage zero |
| Read the proposed next check | Access true; projected overage true; consumed still 1,000 |
| Record check 1,001 | Accepted; consumed 1,001; remaining zero; overage true |
| Repeat check 1,001 with the same key | Original event and snapshot; no extra consumption |
| Read recent stored events | Check 1,001 has an overage snapshot |
| Expire the only subscription and report a new check | UsageLimitExceededException; no event for the denied operation |
| Restore eligibility and move to the next UTC day | Consumed zero; remaining 1,000 |
| Replay yesterday's key today | Yesterday's event and consumed 1,001; today's bucket still zero |

The program throws if a result differs and ends with `PASS: LotTrace soft overage, eligibility, retry and UTC reset checks.` A controlled clock fixes the date at June 15, 2030 so wall-clock time does not change the boundary cases.

## Application responsibilities

An accepted usage event does not run a lot check, charge a payment method, or create an invoice. The application must persist its own job identity and work state, deduplicate execution, and decide how to handle failed work. Keep operation keys stable across retries and unique for new operations, including after a period reset. A replay returns the original usage snapshot, not today's balance.

Remaining usage is clamped to zero, so it cannot represent the number of excess checks. For the fixed allowance in this example, `Math.Max(0L, consumed - limit)` gives the excess count. A billing calculation needs its own policy for price changes, allowance changes, credits, and reconciliation.

The example is intentionally sequential. It does not test worker concurrency or exactly-once external execution. Event-history queries are paginated; the program reads the latest 100 events, not a full billing export.

This sample and its documentation were prepared with AI assistance for Subscrio and verified through executable assertions.
