namespace clean_architecture_feature_access.Application.Common.Interfaces;

/// <summary>
/// Application-owned boundary for customer feature decisions.
/// Application code asks the question it needs answered without depending on an SDK or provider.
/// </summary>
public interface IFeatureAccess
{
    Task<bool> IsEnabledForCustomerAsync(string customerKey, string productKey, string featureKey);
}
