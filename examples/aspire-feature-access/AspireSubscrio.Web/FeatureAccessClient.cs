using System.Net;
using System.Text.Json;
using System.Net.Http.Json;

namespace AspireSubscrio.Web;

public sealed class FeatureAccessClient(HttpClient http)
{
    public async Task<FeatureAccessResponse> CreateReportAsync(string customerKey)
    {
        using var response = await http.GetAsync($"api/reports/{Uri.EscapeDataString(customerKey)}/export");
        if (response.StatusCode is HttpStatusCode.Forbidden or HttpStatusCode.Conflict or HttpStatusCode.NotFound)
        {
            using var error = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
            var code = error.RootElement.TryGetProperty("error", out var value) ? value.GetString() : null;
            var message = code switch
            {
                "scheduled_exports_not_included" => "Scheduled exports are not included in this plan.",
                "saved_report_allowance_missing" => "This account has no saved-report allowance.",
                "saved_report_limit_reached" => "This account has reached its saved-report limit.",
                "demo_customer_not_found" => "The sample customer does not exist.",
                _ => "The account cannot create this report."
            };
            return new(message, customerKey, 0, 0);
        }

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<FeatureAccessResponse>()
            ?? throw new InvalidOperationException("The API returned an empty response.");
    }
}

public sealed record FeatureAccessResponse(
    string Message,
    string CustomerKey,
    int SavedReports,
    int Allowance);
