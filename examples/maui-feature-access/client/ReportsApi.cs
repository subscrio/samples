using System.Net.Http.Json;

namespace SubscrioMaui.Client;

public sealed class ReportsApi(HttpClient httpClient)
{
    public async Task<string> CreateAsync(string title, CancellationToken cancellationToken = default)
    {
        using var response = await httpClient.PostAsJsonAsync(
            "/api/reports",
            new CreateReportRequest(title),
            cancellationToken);

        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        return response.IsSuccessStatusCode
            ? $"Created report. API response: {body}"
            : $"API returned {(int)response.StatusCode}: {body}";
    }

    private sealed record CreateReportRequest(string Title);
}
