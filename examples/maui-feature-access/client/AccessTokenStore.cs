namespace SubscrioMaui.Client;

public interface IAccessTokenStore
{
    Task<string?> GetAsync();
    Task SaveAfterSignInAsync(string accessToken);
}

public sealed class SecureAccessTokenStore : IAccessTokenStore
{
    private const string Key = "api_access_token";

    public Task<string?> GetAsync() => SecureStorage.Default.GetAsync(Key);

    public Task SaveAfterSignInAsync(string accessToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(accessToken);
        return SecureStorage.Default.SetAsync(Key, accessToken);
    }
}
