using System.Text.Json;
using Subscrio.Core.Application.DTOs;
using Subscrio.Core.Application.Errors;
using Subscrio.Core.Config;
using Subscrio.Core.Domain.ValueObjects;

await using var database = new LocalDatabase();
await database.CreateAsync();
var clock = new DemoClock();
using var app = new Subscrio.Core.Subscrio(new SubscrioConfig
{
    Database = new DatabaseConfig
    {
        ConnectionString = database.ConnectionString,
        DatabaseType = DatabaseType.SqlServer
    },
    Clock = clock
});
await app.InstallSchemaAsync();

// A daily allowance with soft enforcement, shared by this customer.
await app.Products.CreateProductAsync(new("lottrace", "LotTrace"));
await app.Features.CreateFeatureAsync(new(
    "lot-checks", "Lot checks", "metered", "0",
    MeteredConfig: new("daily", "soft", "count", "customer")));
await app.Products.AssociateFeatureAsync("lottrace", "lot-checks",
    new FeatureResolutionOptions(SubscriptionRule: "most_generous"));
await app.Plans.CreatePlanAsync(new("lottrace", "operations", "Operations"));
await app.Plans.SetFeatureValueAsync("operations", "lot-checks", "1000");
await app.BillingCycles.CreateBillingCycleAsync(new(
    "operations", "operations-monthly", "Monthly", "months", DurationValue: 1));
await app.Customers.CreateCustomerAsync(new("customer", "LotTrace demo customer"));
await app.Subscriptions.CreateSubscriptionAsync(new(
    "agreement", "customer", "operations-monthly", ActivationDate: clock.UtcNow));

// Fill the allowance. The count meter accepts one unit per report.
for (var check = 1; check <= 1000; check++)
{
    await app.Metering.ReportUsageAsync("customer", "lottrace", "lot-checks", 1,
        new UsageReportOptions($"lot-check-{check}"));
}
var atLimit = await app.Metering.GetUsageAsync("customer", "lottrace", "lot-checks",
    new UsageOptions(RequestedUsage: 0));
AssertEqual("At limit consumed", atLimit.Consumed, 1000L);
AssertEqual("At limit remaining", atLimit.Remaining, 0L);
AssertEqual("At limit overage", atLimit.IsOverage, false);

// A read projects the next operation but does not record it.
var nextCheck = await app.Metering.GetUsageAsync("customer", "lottrace", "lot-checks",
    new UsageOptions(RequestedUsage: 1));
AssertEqual("Next check allowed", nextCheck.HasAccess, true);
AssertEqual("Next check projected overage", nextCheck.IsOverage, true);
AssertEqual("Read leaves consumed unchanged", nextCheck.Consumed, 1000L);

// Accept operation 1,001 and inspect its committed snapshot.
var overage = await app.Metering.ReportUsageAsync("customer", "lottrace", "lot-checks", 1,
    new UsageReportOptions("lot-check-1001"));
AssertEqual("Overage accepted", overage.Usage.HasAccess, true);
AssertEqual("Consumed after overage", overage.Usage.Consumed, 1001L);
AssertEqual("Remaining after overage", overage.Usage.Remaining, 0L);
AssertEqual("Overage flagged", overage.Usage.IsOverage, true);
AssertEqual("Units above allowance", Math.Max(0L, overage.Usage.Consumed - overage.Usage.Limit), 1L);

// Identical retries return the same event; they do not count twice.
var retry = await app.Metering.ReportUsageAsync("customer", "lottrace", "lot-checks", 1,
    new UsageReportOptions("lot-check-1001"));
AssertEqual("Retry returns same event", retry.EventId, overage.EventId);
AssertEqual("Retry consumed", retry.Usage.Consumed, 1001L);
var afterRetry = await app.Metering.GetUsageAsync("customer", "lottrace", "lot-checks",
    new UsageOptions(RequestedUsage: 0));
AssertEqual("Current consumed after retry", afterRetry.Consumed, 1001L);

// Inspect the stored event rather than manufacturing an invoice.
var events = await app.Metering.ListUsageEventsAsync("customer", "lottrace", "lot-checks",
    limit: 100, from: clock.UtcNow.Date, to: clock.UtcNow.Date.AddDays(1));
var stored = events.Single(item => item.IdempotencyKey == "lot-check-1001");
AssertEqual("Stored overage snapshot", stored.Usage.IsOverage, true);

// Soft enforcement still requires an eligible subscription.
await app.Subscriptions.UpdateSubscriptionAsync("agreement",
    new UpdateSubscriptionDto(ExpirationDate: clock.UtcNow));
var denied = await app.Metering.GetUsageAsync("customer", "lottrace", "lot-checks",
    new UsageOptions(RequestedUsage: 1));
AssertEqual("Expired subscription has access", denied.HasAccess, false);
await AssertThrows<UsageLimitExceededException>(() =>
    app.Metering.ReportUsageAsync("customer", "lottrace", "lot-checks", 1,
        new UsageReportOptions("lot-check-denied")));
var afterDenial = await app.Metering.ListUsageEventsAsync("customer", "lottrace", "lot-checks",
    limit: 100, from: clock.UtcNow.Date, to: clock.UtcNow.Date.AddDays(1));
AssertEqual("Denied operation has an event",
    afterDenial.Any(item => item.IdempotencyKey == "lot-check-denied"), false);

// Restore eligibility, then cross the UTC day boundary.
await app.Subscriptions.UpdateSubscriptionAsync("agreement",
    new UpdateSubscriptionDto(ExpirationDate: clock.UtcNow.AddDays(3)));
clock.UtcNow = clock.UtcNow.Date.AddDays(1);
var nextDay = await app.Metering.GetUsageAsync("customer", "lottrace", "lot-checks",
    new UsageOptions(RequestedUsage: 0));
AssertEqual("Next UTC day consumed", nextDay.Consumed, 0L);
AssertEqual("Next UTC day remaining", nextDay.Remaining, 1000L);
var oldRetry = await app.Metering.ReportUsageAsync("customer", "lottrace", "lot-checks", 1,
    new UsageReportOptions("lot-check-1001"));
AssertEqual("Next-day retry returns original event", oldRetry.EventId, overage.EventId);
AssertEqual("Next-day retry returns original consumed", oldRetry.Usage.Consumed, 1001L);
var currentDay = await app.Metering.GetUsageAsync("customer", "lottrace", "lot-checks",
    new UsageOptions(RequestedUsage: 0));
AssertEqual("Next-day retry leaves new bucket unchanged", currentDay.Consumed, 0L);
Console.WriteLine("PASS: LotTrace soft overage, eligibility, retry and UTC reset checks.");

static void AssertEqual<T>(string label, T actual, T expected)
{
    if (!EqualityComparer<T>.Default.Equals(actual, expected))
        throw new InvalidOperationException($"{label}: expected {expected}, got {actual}");
    Console.WriteLine($"{label}: {JsonSerializer.Serialize(actual)}");
}

static async Task AssertThrows<T>(Func<Task> operation) where T : Exception
{
    try { await operation(); }
    catch (T) { Console.WriteLine($"Expired subscription report rejected: {typeof(T).Name}"); return; }
    throw new InvalidOperationException($"Expected {typeof(T).Name}.");
}

public sealed class DemoClock : IClock
{
    public DateTime UtcNow { get; set; } = new(2030, 6, 15, 12, 0, 0, DateTimeKind.Utc);
}
