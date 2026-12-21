using System.Security.Claims;

namespace SubscrioMaui.Api;

public enum CreateReportStatus
{
    Created,
    Unauthenticated,
    FeatureDenied,
    LimitReached
}

public sealed record CreateReportResult(CreateReportStatus Status, int SavedReports, int Allowance);

public sealed record CreateReportRequest(string Title);

public sealed class ReportWorkflow(IFeatureAccess features, ReportStore reports)
{
    public async Task<CreateReportResult> CreateAsync(
        ClaimsPrincipal principal,
        string title,
        CancellationToken cancellationToken = default)
    {
        var customerKey = principal.FindFirst("sub")?.Value;
        if (string.IsNullOrWhiteSpace(customerKey))
            return new(CreateReportStatus.Unauthenticated, 0, 0);

        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("A report title is required.", nameof(title));

        if (!await features.IsEnabledAsync(customerKey, "report-export"))
            return new(CreateReportStatus.FeatureDenied, 0, 0);

        var allowance = await features.GetLimitAsync(customerKey, "saved-report-limit");
        var count = reports.TryCreate(customerKey, title, allowance);
        return count is null
            ? new(CreateReportStatus.LimitReached, reports.Count(customerKey), allowance)
            : new(CreateReportStatus.Created, count.Value, allowance);
    }
}

public sealed class ReportStore
{
    private readonly object _gate = new();
    private readonly Dictionary<string, List<string>> _reports = new(StringComparer.Ordinal);

    public int? TryCreate(string customerKey, string title, int allowance)
    {
        lock (_gate)
        {
            if (allowance < 0)
                throw new InvalidOperationException("A numeric feature limit cannot be negative.");

            if (!_reports.TryGetValue(customerKey, out var items))
                _reports[customerKey] = items = [];

            if (items.Count >= allowance)
                return null;

            items.Add(title);
            return items.Count;
        }
    }

    public int Count(string customerKey)
    {
        lock (_gate)
            return _reports.TryGetValue(customerKey, out var items) ? items.Count : 0;
    }
}
