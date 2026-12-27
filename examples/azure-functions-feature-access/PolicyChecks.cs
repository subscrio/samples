public sealed class VerificationAccess : IFeatureAccess
{
    public Task<bool> EnabledAsync(string customer, string feature) =>
        Task.FromResult(feature == "report-export" && customer is "pro" or "override");

    public Task<int> LimitAsync(string customer, string feature) =>
        Task.FromResult(customer == "override" ? 5 : 3);
}

public static class PolicyChecks
{
    public static async Task RunAsync()
    {
        var policy = new FeaturePolicy(new VerificationAccess());
        foreach (var (customer, count, expected) in new (string?, int, int)[]
        {
            (null, 1, 401), ("basic", 1, 403), ("pro", 3, 200),
            ("pro", 4, 409), ("override", 4, 200), ("pro", 0, 400)
        })
        {
            var result = await policy.DecideAsync(customer, count);
            if (result.Status != expected) throw new Exception($"Expected {expected}, got {result.Status}");
        }
        Console.WriteLine("Policy checks passed with a fake feature reader.");
    }
}

