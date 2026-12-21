using Microsoft.Extensions.Logging;

namespace SubscrioMaui.Client;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .ConfigureFonts(fonts =>
            {
                fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
                fonts.AddFont("OpenSans-Semibold.ttf", "OpenSansSemibold");
            });

#if ANDROID
        var apiBaseAddress = "https://10.0.2.2:7081";
#else
        var apiBaseAddress = "https://localhost:7081";
#endif
        builder.Services.AddSingleton<IAccessTokenStore, SecureAccessTokenStore>();
        builder.Services.AddTransient<BearerTokenHandler>();
        builder.Services.AddHttpClient<ReportsApi>(client =>
            {
                client.BaseAddress = new Uri(apiBaseAddress);
                client.Timeout = TimeSpan.FromSeconds(20);
            })
            .AddHttpMessageHandler<BearerTokenHandler>();
        builder.Services.AddTransient<MainPage>();

#if DEBUG
        builder.Logging.AddDebug();
#endif
        return builder.Build();
    }
}
