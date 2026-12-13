var builder = DistributedApplication.CreateBuilder(args);

var subscrioDatabase = builder.AddConnectionString("subscrio");

var apiService = builder.AddDotnetProject("apiservice", "../AspireSubscrio.ApiService/AspireSubscrio.ApiService.csproj")
    .WithReference(subscrioDatabase)
    .WithHttpHealthCheck("/health");

builder.AddDotnetProject("webfrontend", "../AspireSubscrio.Web/AspireSubscrio.Web.csproj")
    .WithExternalHttpEndpoints()
    .WithHttpHealthCheck("/health")
    .WithReference(apiService)
    .WaitFor(apiService);

builder.Build().Run();
