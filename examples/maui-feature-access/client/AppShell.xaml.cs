using Microsoft.Extensions.DependencyInjection;

namespace SubscrioMaui.Client;

public partial class AppShell : Shell
{
    public AppShell(IServiceProvider services)
    {
        InitializeComponent();
        Items.Clear();
        Items.Add(new ShellContent
        {
            Title = "Report access",
            Content = services.GetRequiredService<MainPage>()
        });
    }
}
