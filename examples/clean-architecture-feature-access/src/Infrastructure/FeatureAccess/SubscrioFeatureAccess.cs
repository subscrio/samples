using clean_architecture_feature_access.Application.Common.Interfaces;
using SubscrioInstance = Subscrio.Core.Subscrio;

namespace clean_architecture_feature_access.Infrastructure.FeatureAccess;

/// <summary>Infrastructure adapter that delegates feature resolution to Subscrio.</summary>
public sealed class SubscrioFeatureAccess(SubscrioInstance subscrio) : IFeatureAccess
{
    public Task<bool> IsEnabledForCustomerAsync(
        string customerKey,
        string productKey,
        string featureKey) =>
        subscrio.FeatureChecker.IsEnabledForCustomerAsync(customerKey, productKey, featureKey);
}
