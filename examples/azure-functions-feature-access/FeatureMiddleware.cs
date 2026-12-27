using System.Net;
using System.Web;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Azure.Functions.Worker.Middleware;
using Microsoft.Extensions.DependencyInjection;

public sealed class FeatureMiddleware : IFunctionsWorkerMiddleware
{
    public async Task Invoke(FunctionContext context, FunctionExecutionDelegate next)
    {
        var request = await context.GetHttpRequestDataAsync()
            ?? throw new InvalidOperationException("Expected an HTTP trigger.");
        var services = context.InstanceServices;
        var auth = request.Headers.TryGetValues("Authorization", out var values) ? values.FirstOrDefault() : null;
        var customer = services.GetRequiredService<TokenIdentity>().Customer(auth);
        var count = 1;
        if (context.FunctionDefinition.Name == "ExportBatch")
        {
            var raw = HttpUtility.ParseQueryString(request.Url.Query)["count"];
            if (!int.TryParse(raw, out count)) count = 0;
        }
        var decision = await new FeaturePolicy(services.GetRequiredService<IFeatureAccess>())
            .DecideAsync(customer, count);
        if (decision.Status != 200)
        {
            var response = request.CreateResponse((HttpStatusCode)decision.Status);
            await response.WriteStringAsync(decision.Code);
            context.GetInvocationResult().Value = response;
            return;
        }
        context.Items["customer"] = customer!;
        await next(context);
    }
}
