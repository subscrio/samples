using Amazon.Lambda.Annotations;
using Amazon.Lambda.Annotations.APIGateway;
using Amazon.Lambda.APIGatewayEvents;
using Amazon.Lambda.Core;

[assembly: LambdaSerializer(typeof(Amazon.Lambda.Serialization.SystemTextJson.DefaultLambdaJsonSerializer))]
namespace LambdaFeatureAccess;

public sealed class Functions(FeaturePolicy policy, TokenIdentity identity)
{
    [LambdaFunction]
    [HttpApi(LambdaHttpMethod.Post, "/reports/export")]
    public async Task<APIGatewayHttpApiV2ProxyResponse> Export(APIGatewayHttpApiV2ProxyRequest request)
    {
        var authorization = request.Headers?.FirstOrDefault(h =>
            h.Key.Equals("authorization", StringComparison.OrdinalIgnoreCase)).Value;
        var customer = identity.Customer(authorization);
        string? raw = null;
        request.QueryStringParameters?.TryGetValue("count", out raw);
        var count = int.TryParse(raw, out var n) ? n : 0;
        var decision = await policy.DecideAsync(customer, count);
        return new APIGatewayHttpApiV2ProxyResponse
        {
            StatusCode = decision.Status,
            Headers = new Dictionary<string, string> { ["content-type"] = "application/json" },
            Body = System.Text.Json.JsonSerializer.Serialize(new { code = decision.Code })
        };
    }
}
