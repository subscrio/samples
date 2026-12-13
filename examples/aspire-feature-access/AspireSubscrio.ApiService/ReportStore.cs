namespace AspireSubscrio.Api;

public sealed class ReportStore
{
    private readonly object sync = new();
    private readonly Dictionary<string, int> savedReports = new(StringComparer.Ordinal);

    public int? TryCreate(string customerKey, int allowance)
    {
        lock (sync)
        {
            var current = savedReports.GetValueOrDefault(customerKey);
            if (current >= allowance)
                return null;

            var next = current + 1;
            savedReports[customerKey] = next;
            return next;
        }
    }
}
