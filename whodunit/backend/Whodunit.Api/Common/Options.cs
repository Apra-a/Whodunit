namespace Whodunit.Api.Common;

public class GeminiOptions
{
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>Tried first.</summary>
    public string Model { get; set; } = "gemini-3.5-flash-lite";

    /// <summary>Tried in order when the main model is overloaded (503), rate limited (429) or not available (404).</summary>
    public string[] FallbackModels { get; set; } = Array.Empty<string>();

    public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com/v1beta";
    public int TimeoutSeconds { get; set; } = 90;
}

public class JwtOptions
{
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "Whodunit";
    public string Audience { get; set; } = "WhodunitClient";
    public int ExpiryHours { get; set; } = 72;
}
