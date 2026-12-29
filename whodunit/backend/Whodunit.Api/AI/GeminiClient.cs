using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Options;
using Whodunit.Api.Common;

namespace Whodunit.Api.AI;

/// <summary>
/// Calls the Gemini generateContent REST endpoint. One retry on timeouts, 429 and 5xx,
/// then a friendly AiUnavailableException.
/// </summary>
public class GeminiClient : IGeminiClient
{
    private readonly HttpClient _http;
    private readonly GeminiOptions _options;
    private readonly ILogger<GeminiClient> _logger;

    public GeminiClient(HttpClient http, IOptions<GeminiOptions> options, ILogger<GeminiClient> logger)
    {
        _http = http;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<string> GenerateAsync(
        string systemInstruction, IReadOnlyList<ChatTurn> turns, bool jsonOutput, double temperature,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey) || _options.ApiKey.StartsWith("YOUR_"))
            throw new AiUnavailableException("The Gemini API key isn't set. Add it to appsettings.json under Gemini:ApiKey.");

        var body = new JsonObject
        {
            ["systemInstruction"] = new JsonObject
            {
                ["parts"] = new JsonArray(new JsonObject { ["text"] = systemInstruction })
            },
            ["contents"] = new JsonArray(turns.Select(t => (JsonNode)new JsonObject
            {
                ["role"] = t.Role,
                ["parts"] = new JsonArray(new JsonObject { ["text"] = t.Text })
            }).ToArray()),
            ["generationConfig"] = new JsonObject
            {
                ["responseMimeType"] = jsonOutput ? "application/json" : "text/plain"
            }
        };

        var url = $"{_options.BaseUrl.TrimEnd('/')}/models/{_options.Model}:generateContent";
        const int maxAttempts = 2; // first try + one retry

        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(_options.TimeoutSeconds));

            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, url)
                {
                    Content = JsonContent.Create(body)
                };
                request.Headers.Add("x-goog-api-key", _options.ApiKey);

                using var response = await _http.SendAsync(request, timeout.Token);
                var raw = await response.Content.ReadAsStringAsync(timeout.Token);

                if (response.IsSuccessStatusCode)
                {
                    var text = ExtractText(raw);
                    if (!string.IsNullOrWhiteSpace(text)) return text;
                    _logger.LogWarning("Gemini returned no text (attempt {Attempt}): {Raw}", attempt, Truncate(raw));
                }
                else if (IsRetryable(response.StatusCode))
                {
                    _logger.LogWarning("Gemini {Status} (attempt {Attempt}): {Raw}", (int)response.StatusCode, attempt, Truncate(raw));
                    if (response.StatusCode == HttpStatusCode.TooManyRequests && attempt == maxAttempts)
                        throw new AiUnavailableException("The storyteller is out of breath (AI rate limit reached). Wait a minute and try again.");
                }
                else
                {
                    _logger.LogError("Gemini {Status}: {Raw}", (int)response.StatusCode, Truncate(raw));
                    throw new AiUnavailableException("The AI service rejected the request. Check the Gemini API key and model name.");
                }
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested)
            {
                _logger.LogWarning("Gemini timed out (attempt {Attempt})", attempt);
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(ex, "Gemini network error (attempt {Attempt})", attempt);
            }

            if (attempt < maxAttempts) await Task.Delay(TimeSpan.FromSeconds(1.5), ct);
        }

        throw new AiUnavailableException("The AI took too long to answer. Please try again in a moment.");
    }

    private static bool IsRetryable(HttpStatusCode code)
        => code == HttpStatusCode.TooManyRequests || (int)code >= 500;

    private static string? ExtractText(string raw)
    {
        using var doc = JsonDocument.Parse(raw);
        if (!doc.RootElement.TryGetProperty("candidates", out var candidates) || candidates.GetArrayLength() == 0)
            return null;

        var first = candidates[0];
        if (!first.TryGetProperty("content", out var content) || !content.TryGetProperty("parts", out var parts))
            return null;

        return string.Concat(parts.EnumerateArray()
            .Where(p => p.TryGetProperty("text", out _))
            .Select(p => p.GetProperty("text").GetString()));
    }

    private static string Truncate(string s) => s.Length > 500 ? s[..500] + "…" : s;
}
