using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

using Microsoft.IdentityModel.Tokens;

public sealed class TokenIdentity
{
    private readonly TokenValidationParameters parameters;
    public TokenIdentity(string signingKey, string issuer, string audience)
    {
        var key = Convert.FromBase64String(signingKey
            ?? throw new InvalidOperationException("Set TokenSigningKeyBase64."));
        if (key.Length < 32) throw new InvalidOperationException("Use at least 32 random key bytes.");
        parameters = new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = issuer ?? throw new InvalidOperationException("Set TokenIssuer."),
            ValidateAudience = true, ValidAudience = audience ?? throw new InvalidOperationException("Set TokenAudience."),
            ValidateLifetime = true, RequireExpirationTime = true, ClockSkew = TimeSpan.Zero,
            ValidateIssuerSigningKey = true, IssuerSigningKey = new SymmetricSecurityKey(key),
            RequireSignedTokens = true, ValidAlgorithms = new[] { SecurityAlgorithms.HmacSha256 }
        };
    }
    public string? Customer(string? authorization)
    {
        if (authorization is null || !authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)) return null;
        try
        {
            var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
            ClaimsPrincipal principal = handler.ValidateToken(authorization[7..], parameters, out _);
            return principal.FindFirst("sub")?.Value;
        }
        catch (SecurityTokenException) { return null; }
        catch (ArgumentException) { return null; }
    }
}
