using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Amazon.Lambda.APIGatewayEvents;
using Microsoft.IdentityModel.Tokens;
using LambdaFeatureAccess;

var key = RandomNumberGenerator.GetBytes(32);
var identity = new TokenIdentity(Convert.ToBase64String(key), "test-issuer", "test-api");
string Token(string customer, byte[] signingKey) => new JwtSecurityTokenHandler().WriteToken(
    new JwtSecurityToken("test-issuer", "test-api", new[] { new Claim("sub", customer) },
        expires: DateTime.UtcNow.AddMinutes(5),
        signingCredentials: new SigningCredentials(new SymmetricSecurityKey(signingKey), SecurityAlgorithms.HmacSha256)));
var function = new Functions(new FeaturePolicy(new FakeAccess()), identity);
foreach (var (token, count, expected) in new (string?, string, int)[] {
    (null, "1", 401), (Token("pro", RandomNumberGenerator.GetBytes(32)), "1", 401),
    (Token("basic", key), "1", 403), (Token("pro", key), "3", 200),
    (Token("pro", key), "4", 409), (Token("override", key), "4", 200),
    (Token("pro", key), "0", 400)
}) {
    var request = new APIGatewayHttpApiV2ProxyRequest {
        Headers = new Dictionary<string, string> { ["authorization"] = token is null ? "" : "Bearer " + token },
        QueryStringParameters = new Dictionary<string, string> { ["count"] = count }
    };
    var response = await function.Export(request);
    if (response.StatusCode != expected) throw new Exception($"Expected {expected}, got {response.StatusCode}");
}
Console.WriteLine("Seven handler checks passed with signed test tokens and fake feature access.");

sealed class FakeAccess : IFeatureAccess {
    public Task<bool> EnabledAsync(string customer, string feature) => Task.FromResult(customer is "pro" or "override");
    public Task<int> LimitAsync(string customer, string feature) => Task.FromResult(customer == "override" ? 5 : 3);
}
