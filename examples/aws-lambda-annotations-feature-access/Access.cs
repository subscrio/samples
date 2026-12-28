using SubscrioInstance = Subscrio.Core.Subscrio;
namespace LambdaFeatureAccess;

public interface IFeatureAccess
{
    Task<bool> EnabledAsync(string customer, string feature);
    Task<int> LimitAsync(string customer, string feature);
}
public sealed class SubscrioAccess(SubscrioInstance subscrio, string product) : IFeatureAccess
{
    public Task<bool> EnabledAsync(string customer, string feature) =>
        subscrio.FeatureChecker.IsEnabledForCustomerAsync(customer, product, feature);
    public Task<int> LimitAsync(string customer, string feature) =>
        subscrio.FeatureChecker.GetValueForCustomerAsync<int>(customer, product, feature, 0);
}
public sealed record Decision(int Status, string Code);
public sealed class FeaturePolicy(IFeatureAccess access)
{
    public async Task<Decision> DecideAsync(string? customer, int count)
    {
        if (string.IsNullOrWhiteSpace(customer)) return new(401, "authentication_required");
        if (count <= 0) return new(400, "invalid_count");
        if (!await access.EnabledAsync(customer, "report-export")) return new(403, "feature_not_included");
        var limit = await access.LimitAsync(customer, "export-batch-limit");
        if (count > limit) return new(409, "export_limit_exceeded");
        return new(200, "allowed");
    }
}
