using Subscrio.Core.Application.DTOs;
using Subscrio.Core.Domain.ValueObjects;
using SubscrioInstance = Subscrio.Core.Subscrio;

namespace AspireSubscrio.Api;

public static class Catalog
{
    public const string ProductKey = "aspiredesk";
    public const string ExportFeatureKey = "scheduled-exports";
    public const string SavedReportFeatureKey = "saved-reports";

    public static readonly string[] DemoCustomers =
    [
        "starter-customer",
        "team-customer",
        "no-plan-customer"
    ];

    public static async Task SeedAsync(SubscrioInstance subscrio)
    {
        if (await subscrio.Products.GetProductAsync(ProductKey) is null)
            await subscrio.Products.CreateProductAsync(new CreateProductDto(ProductKey, "AspireDesk"));

        if (await subscrio.Features.GetFeatureAsync(ExportFeatureKey) is null)
            await subscrio.Features.CreateFeatureAsync(new CreateFeatureDto(
                Key: ExportFeatureKey,
                DisplayName: "Scheduled report exports",
                ValueType: "toggle",
                DefaultValue: "false"));

        if (await subscrio.Features.GetFeatureAsync(SavedReportFeatureKey) is null)
            await subscrio.Features.CreateFeatureAsync(new CreateFeatureDto(
                Key: SavedReportFeatureKey,
                DisplayName: "Saved reports",
                ValueType: "numeric",
                DefaultValue: "0"));

        await subscrio.Products.AssociateFeatureAsync(ProductKey, ExportFeatureKey);
        await subscrio.Products.AssociateFeatureAsync(ProductKey, SavedReportFeatureKey);

        foreach (var (key, name, enabled, reportLimit) in new[]
        {
            ("aspiredesk-starter", "Starter", "false", "2"),
            ("aspiredesk-team", "Team", "true", "10")
        })
        {
            if (await subscrio.Plans.GetPlanAsync(key) is null)
                await subscrio.Plans.CreatePlanAsync(new CreatePlanDto(ProductKey, key, name));
            await subscrio.Plans.SetFeatureValueAsync(key, ExportFeatureKey, enabled);
            await subscrio.Plans.SetFeatureValueAsync(key, SavedReportFeatureKey, reportLimit);

            var billingCycleKey = $"{key}-monthly";
            if (await subscrio.BillingCycles.GetBillingCycleAsync(billingCycleKey) is null)
                await subscrio.BillingCycles.CreateBillingCycleAsync(new CreateBillingCycleDto(
                    PlanKey: key,
                    Key: billingCycleKey,
                    DisplayName: $"{name} monthly",
                    DurationUnit: "months",
                    DurationValue: 1));
        }

        foreach (var customerKey in DemoCustomers)
            if (await subscrio.Customers.GetCustomerAsync(customerKey) is null)
                await subscrio.Customers.CreateCustomerAsync(new CreateCustomerDto(customerKey, customerKey));

        foreach (var (subscriptionKey, customerKey, billingCycleKey) in new[]
        {
            ("starter-subscription", "starter-customer", "aspiredesk-starter-monthly"),
            ("team-subscription", "team-customer", "aspiredesk-team-monthly")
        })
        {
            if (await subscrio.Subscriptions.GetSubscriptionAsync(subscriptionKey) is null)
                await subscrio.Subscriptions.CreateSubscriptionAsync(new CreateSubscriptionDto(
                    Key: subscriptionKey,
                    CustomerKey: customerKey,
                    BillingCycleKey: billingCycleKey));
        }

        await subscrio.Subscriptions.AddFeatureOverrideAsync(
            "team-subscription", SavedReportFeatureKey, "25", OverrideType.Permanent);
    }
}
