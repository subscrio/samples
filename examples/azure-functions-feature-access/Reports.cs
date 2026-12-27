using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;

public sealed class Reports
{
    [Function("ExportReport")]
    public Task<HttpResponseData> Export([HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "reports/export")] HttpRequestData request,
        FunctionContext context) => Accepted(request, context);

    [Function("ExportBatch")]
    public Task<HttpResponseData> Batch([HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "reports/batch")] HttpRequestData request,
        FunctionContext context) => Accepted(request, context);

    private static async Task<HttpResponseData> Accepted(HttpRequestData request, FunctionContext context)
    {
        var response = request.CreateResponse(HttpStatusCode.Accepted);
        await response.WriteStringAsync("Accepted for " + context.Items["customer"]);
        return response;
    }
}
