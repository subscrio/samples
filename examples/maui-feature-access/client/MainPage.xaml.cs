namespace SubscrioMaui.Client;

public partial class MainPage(ReportsApi reportsApi) : ContentPage
{
    private async void OnCreateClicked(object? sender, EventArgs e)
    {
        CreateButton.IsEnabled = false;
        try
        {
            StatusLabel.Text = await reportsApi.CreateAsync(TitleEntry.Text ?? string.Empty);
        }
        catch (HttpRequestException exception)
        {
            StatusLabel.Text = $"The API request failed: {exception.Message}";
        }
        catch (TaskCanceledException)
        {
            StatusLabel.Text = "The API request timed out.";
        }
        finally
        {
            CreateButton.IsEnabled = true;
        }
    }
}
