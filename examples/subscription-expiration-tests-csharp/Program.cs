using Subscrio.Core.Application.DTOs;
using Subscrio.Core.Config;
using Subscrio.Core.Domain.ValueObjects;

const string productKey = "inspectroute";
const string featureKey = "create-report";
const string planKey = "inspector";
const string billingCycleKey = "inspector-monthly";
const string customerKey = "customer";
const string subscriptionKey = "agreement";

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

await app.Products.CreateProductAsync(new(productKey, "InspectRoute"));
await app.Features.CreateFeatureAsync(new(featureKey, "Create report", "toggle", "false"));

await app.Products.AssociateFeatureAsync(
    productKey,
    featureKey,
    new FeatureResolutionOptions(SubscriptionRule: "most_generous"));

await app.Plans.CreatePlanAsync(new(productKey, planKey, "Inspector"));
await app.Plans.SetFeatureValueAsync(planKey, featureKey, "true");

await app.BillingCycles.CreateBillingCycleAsync(new(
    planKey,
    billingCycleKey,
    "Monthly",
    "months",
    DurationValue: 1));

await app.Customers.CreateCustomerAsync(new(customerKey, "InspectRoute demo customer"));
await app.Subscriptions.CreateSubscriptionAsync(new(
    subscriptionKey,
    customerKey,
    billingCycleKey));

var expirationDate = new DateTime(2030, 6, 15, 12, 0, 0, DateTimeKind.Utc);
await app.Subscriptions.UpdateSubscriptionAsync(
    subscriptionKey,
    new UpdateSubscriptionDto(ExpirationDate: expirationDate));

clock.UtcNow = expirationDate.AddMilliseconds(-1);
var beforeExpiration = await app.FeatureChecker.IsEnabledForCustomerAsync(
    customerKey,
    productKey,
    featureKey);
if (beforeExpiration != true)
    throw new InvalidOperationException("Access should be enabled before expiration.");
Console.WriteLine($"One millisecond before expiration: {beforeExpiration}");

clock.UtcNow = expirationDate;
var atExpiration = await app.FeatureChecker.IsEnabledForCustomerAsync(
    customerKey,
    productKey,
    featureKey);
if (atExpiration != false)
    throw new InvalidOperationException("Access should be disabled at expiration.");
Console.WriteLine($"At expiration: {atExpiration}");

clock.UtcNow = expirationDate.AddMilliseconds(1);
var afterExpiration = await app.FeatureChecker.IsEnabledForCustomerAsync(
    customerKey,
    productKey,
    featureKey);
if (afterExpiration != false)
    throw new InvalidOperationException("Access should remain disabled after expiration.");
Console.WriteLine($"One millisecond after expiration: {afterExpiration}");

var subscriptionValue = await app.FeatureChecker.IsEnabledForSubscriptionAsync(
    subscriptionKey,
    featureKey);
if (subscriptionValue != true)
    throw new InvalidOperationException("The subscription-level plan value should remain true.");
Console.WriteLine($"Configured subscription value: {subscriptionValue}");

Console.WriteLine("PASS: customer access ends at the configured expiration time.");

public sealed class DemoClock : IClock
{
    private DateTime? value;

    public DateTime UtcNow
    {
        get => value ?? DateTime.UtcNow;
        set => this.value = value;
    }
}
