namespace SubscrioMaui.Api;

public interface IFeatureAccess
{
    Task<bool> IsEnabledAsync(string customerKey, string featureKey);
    Task<int> GetLimitAsync(string customerKey, string featureKey);
}
