using Xunit;
using System.Security.Claims;
using SubscrioMaui.Api;

namespace SubscrioMaui.Api.Tests;

public sealed class AccessWorkflowTests
{
    [Fact]
    public async Task MissingVerifiedSubjectIsDeniedBeforeFeatureLookup()
    {
        var features = new FakeFeatures(enabled: true, limit: 2);
        var workflow = new ReportWorkflow(features, new ReportStore());

        var result = await workflow.CreateAsync(new ClaimsPrincipal(new ClaimsIdentity()), "Quarterly");

        Assert.Equal(CreateReportStatus.Unauthenticated, result.Status);
        Assert.Equal(0, features.Calls);
    }

    [Fact]
    public async Task DisabledFeatureIsDeniedBeforeReportCreation()
    {
        var features = new FakeFeatures(enabled: false, limit: 2);
        var workflow = new ReportWorkflow(features, new ReportStore());

        var result = await workflow.CreateAsync(User("customer-a"), "Quarterly");

        Assert.Equal(CreateReportStatus.FeatureDenied, result.Status);
    }

    [Fact]
    public async Task EnabledFeatureCreatesUpToTheResolvedNumericLimit()
    {
        var store = new ReportStore();
        var workflow = new ReportWorkflow(new FakeFeatures(enabled: true, limit: 2), store);

        var first = await workflow.CreateAsync(User("customer-a"), "First");
        var second = await workflow.CreateAsync(User("customer-a"), "Second");
        var third = await workflow.CreateAsync(User("customer-a"), "Third");

        Assert.Equal(CreateReportStatus.Created, first.Status);
        Assert.Equal(CreateReportStatus.Created, second.Status);
        Assert.Equal(CreateReportStatus.LimitReached, third.Status);
        Assert.Equal(2, store.Count("customer-a"));
    }

    [Fact]
    public async Task CustomerOverrideChangesOnlyThatCustomersResolvedLimit()
    {
        var features = new FakeFeatures(enabled: true, limit: 1);
        features.Limits["customer-a"] = 2;
        var workflow = new ReportWorkflow(features, new ReportStore());

        Assert.Equal(CreateReportStatus.Created, (await workflow.CreateAsync(User("customer-a"), "One")).Status);
        Assert.Equal(CreateReportStatus.Created, (await workflow.CreateAsync(User("customer-a"), "Two")).Status);
        Assert.Equal(CreateReportStatus.LimitReached, (await workflow.CreateAsync(User("customer-a"), "Three")).Status);
        Assert.Equal(CreateReportStatus.Created, (await workflow.CreateAsync(User("customer-b"), "One")).Status);
        Assert.Equal(CreateReportStatus.LimitReached, (await workflow.CreateAsync(User("customer-b"), "Two")).Status);
    }

    [Fact]
    public async Task MissingOrZeroLimitDoesNotCreateAReport()
    {
        var workflow = new ReportWorkflow(new FakeFeatures(enabled: true, limit: 0), new ReportStore());

        var result = await workflow.CreateAsync(User("customer-a"), "Quarterly");

        Assert.Equal(CreateReportStatus.LimitReached, result.Status);
    }

    [Fact]
    public async Task FeatureServiceFailureIsNotConvertedIntoAccess()
    {
        var workflow = new ReportWorkflow(new FailingFeatures(), new ReportStore());

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => workflow.CreateAsync(User("customer-a"), "Quarterly"));
    }

    private sealed class FailingFeatures : IFeatureAccess
    {
        public Task<bool> IsEnabledAsync(string customerKey, string featureKey) =>
            throw new InvalidOperationException("Feature service unavailable.");

        public Task<int> GetLimitAsync(string customerKey, string featureKey) =>
            throw new InvalidOperationException("Feature service unavailable.");
    }
    private static ClaimsPrincipal User(string subject) =>
        new(new ClaimsIdentity([new Claim("sub", subject)], "test"));

    private sealed class FakeFeatures(bool enabled, int limit) : IFeatureAccess
    {
        public int Calls { get; private set; }
        public Dictionary<string, int> Limits { get; } = new(StringComparer.Ordinal);

        public Task<bool> IsEnabledAsync(string customerKey, string featureKey)
        {
            Calls++;
            return Task.FromResult(enabled);
        }

        public Task<int> GetLimitAsync(string customerKey, string featureKey) =>
            Task.FromResult(Limits.TryGetValue(customerKey, out var value) ? value : limit);
    }
}
