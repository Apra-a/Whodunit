using System.Text.Json;
using System.Text.Json.Serialization;

namespace Whodunit.Api.Common;

public static class JsonDefaults
{
    public static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
        Converters = { new JsonStringEnumConverter() }
    };

    /// <summary>Models sometimes wrap JSON in ``` fences. Strip them before parsing.</summary>
    public static string StripFences(string text)
    {
        var t = text.Trim();
        if (t.StartsWith("```"))
        {
            var firstNewLine = t.IndexOf('\n');
            if (firstNewLine >= 0) t = t[(firstNewLine + 1)..];
            if (t.EndsWith("```")) t = t[..^3];
        }
        return t.Trim();
    }
}
