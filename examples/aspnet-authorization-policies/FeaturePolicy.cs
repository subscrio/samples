using Microsoft.AspNetCore.Authorization;
using SubscrioInstance = Subscrio.Core.Subscrio;

public interface IFeatureAccess
{
    Task<bool> IsEnabledAsync(string customer, string feature);
    Task<int> GetLimitAsync(string customer, string feature);
}

public sealed class SubscrioFeatureAccess(SubscrioInstance subscrio, string product) : IFeatureAccess
{
    public Task<bool> IsEnabledAsync(string customer, string feature) =>
        subscrio.FeatureChecker.IsEnabledForCustomerAsync(customer, product, feature);

    public Task<int> GetLimitAsync(string customer, string feature) =>
        subscrio.FeatureChecker.GetValueForCustomerAsync<int>(customer, product, feature, 0);
}

public sealed record FeatureRequirement(string Key) : IAuthorizationRequirement;

public sealed class FeatureHandler(IFeatureAccess access)
    : AuthorizationHandler<FeatureRequirement>
{
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context, FeatureRequirement requirement)
    {
        var customer = context.User.FindFirst("sub")?.Value;
        if (context.User.Identity?.IsAuthenticated != true || string.IsNullOrWhiteSpace(customer))
            return;

        if (await access.IsEnabledAsync(customer, requirement.Key))
            context.Succeed(requirement);
    }
}
