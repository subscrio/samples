using SubscrioInstance = Subscrio.Core.Subscrio;

namespace SubscrioMaui.Api;

public sealed class SubscrioFeatureAccess(SubscrioInstance subscrio, string productKey) : IFeatureAccess
{
    public Task<bool> IsEnabledAsync(string customerKey, string featureKey) =>
        subscrio.FeatureChecker.IsEnabledForCustomerAsync(customerKey, productKey, featureKey);

    public Task<int> GetLimitAsync(string customerKey, string featureKey) =>
        subscrio.FeatureChecker.GetValueForCustomerAsync<int>(customerKey, productKey, featureKey, 0);
}
