using System.Diagnostics;
using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Options;
using Whodunit.Api.Common;

namespace Whodunit.Api.AI;

/// <summary>
/// Calls the Gemini generateContent REST endpoint.
///
/// Free-tier Gemini models regularly answer 503 "This model is currently experiencing high demand"
/// when Google's capacity is stretched. That is not a bug in our code or the key, so this client:
///  1. retries the same model up to 3 times with growing pauses (honouring Retry-After when sent),
///  2. then moves on to the next model in Gemini:FallbackModels,
///  3. and only then gives the player a friendly "busy" message.
/// </summary>
public class GeminiClient : IGeminiClient
{
    private const int AttemptsPerModel = 3;
    private static readonly TimeSpan[] Backoff = { TimeSpan.FromSeconds(2), TimeSpan.FromSeconds(5) };
    private static readonly TimeSpan MaxRetryAfter = TimeSpan.FromSeconds(10);

    private enum Outcome { Success, Retry, NextModel, Fatal }

    private record Attempt(Outcome Outcome, string? Text, int? Status, string Detail, TimeSpan? RetryAfter = null);

    private readonly HttpClient _http;
    private readonly GeminiOptions _options;
    private readonly ILogger<GeminiClient> _logger;

    public GeminiClient(HttpClient http, IOptions<GeminiOptions> options, ILogger<GeminiClient> logger)
    {
        _http = http;
        _options = options.Value;
        _logger = logger;
    }

    private IReadOnlyList<string> Models => new[] { _options.Model }
        .Concat(_options.FallbackModels ?? Array.Empty<string>())
        .Where(m => !string.IsNullOrWhiteSpace(m))
        .Select(m => m.Trim())
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToList();

    private void EnsureKey()
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey) || _options.ApiKey.StartsWith("YOUR_"))
            throw new AiUnavailableException(
                "The Gemini API key isn't set. Run: dotnet user-secrets set \"Gemini:ApiKey\" \"your-key\" in the Whodunit.Api folder.");
    }

    public async Task<string> GenerateAsync(
        string systemInstruction, IReadOnlyList<ChatTurn> turns, bool jsonOutput, double temperature,
        CancellationToken ct = default)
    {
        EnsureKey();
        var body = BuildBody(systemInstruction, turns, jsonOutput);
        var sawRateLimit = false;

        foreach (var model in Models)
        {
            for (var attempt = 1; attempt <= AttemptsPerModel; attempt++)
            {
                var result = await SendOnceAsync(model, body, ct);
                sawRateLimit |= result.Status == 429;

                switch (result.Outcome)
                {
                    case Outcome.Success:
                        if (model != _options.Model)
                            _logger.LogInformation("Answered by fallback model {Model}", model);
                        return result.Text!;

                    case Outcome.Fatal:
                        _logger.LogError("{Model} rejected the request ({Status}): {Detail}", model, result.Status, result.Detail);
                        throw new AiUnavailableException(result.Status is 401 or 403 || result.Detail.Contains("API key", StringComparison.OrdinalIgnoreCase)
                            ? "Gemini rejected the API key. Check it in Google AI Studio and set it again with dotnet user-secrets."
                            : "Gemini rejected the request. Check the backend log for details.");

                    case Outcome.NextModel:
                        _logger.LogWarning("{Model} can't be used ({Status}): {Detail}. Trying the next model.", model, result.Status, result.Detail);
                        attempt = AttemptsPerModel; // leave the retry loop
                        break;

                    case Outcome.Retry:
                        _logger.LogWarning("{Model} attempt {Attempt}/{Max} failed ({Status}): {Detail}",
                            model, attempt, AttemptsPerModel, result.Status?.ToString() ?? "no response", result.Detail);
                        if (attempt < AttemptsPerModel)
                        {
                            var wait = result.RetryAfter is { } ra && ra <= MaxRetryAfter
                                ? ra
                                : Backoff[Math.Min(attempt - 1, Backoff.Length - 1)];
                            await Task.Delay(wait, ct);
                        }
                        break;
                }
            }
        }

        throw new AiUnavailableException(sawRateLimit
            ? "You've hit Gemini's free-tier limit for now. Wait a minute and try again."
            : "Gemini's free-tier servers are busy right now. Give it a minute and try again.");
    }

    public async Task<IReadOnlyList<ModelProbe>> ProbeAsync(CancellationToken ct = default)
    {
        EnsureKey();
        var body = BuildBody("Reply with the single word: ok", new[] { new ChatTurn("user", "ping") }, jsonOutput: false);
        var probes = new List<ModelProbe>();
        foreach (var model in Models)
        {
            var sw = Stopwatch.StartNew();
            var r = await SendOnceAsync(model, body, ct);
            probes.Add(new ModelProbe(model, r.Outcome == Outcome.Success, r.Status,
                r.Outcome == Outcome.Success ? "Working" : r.Detail, sw.ElapsedMilliseconds));
        }
        return probes;
    }

    private async Task<Attempt> SendOnceAsync(string model, JsonObject body, CancellationToken ct)
    {
        var url = $"{_options.BaseUrl.TrimEnd('/')}/models/{model}:generateContent";
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(_options.TimeoutSeconds));

        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
            request.Headers.Add("x-goog-api-key", _options.ApiKey);

            using var response = await _http.SendAsync(request, timeout.Token);
            var raw = await response.Content.ReadAsStringAsync(timeout.Token);
            var status = (int)response.StatusCode;

            if (response.IsSuccessStatusCode)
            {
                var text = ExtractText(raw);
                return string.IsNullOrWhiteSpace(text)
                    ? new Attempt(Outcome.Retry, null, status, "Empty answer (possibly blocked by a safety filter)")
                    : new Attempt(Outcome.Success, text, status, "OK");
            }

            var detail = ErrorMessage(raw);
            var retryAfter = response.Headers.RetryAfter?.Delta;

            return response.StatusCode switch
            {
                HttpStatusCode.ServiceUnavailable => new Attempt(Outcome.Retry, null, status, detail, retryAfter),   // overloaded
                HttpStatusCode.TooManyRequests    => new Attempt(Outcome.Retry, null, status, detail, retryAfter),   // rate limit
                HttpStatusCode.NotFound           => new Attempt(Outcome.NextModel, null, status, detail),           // model not available to this key
                HttpStatusCode.BadRequest when !detail.Contains("API key", StringComparison.OrdinalIgnoreCase)
                                                  && detail.Contains("model", StringComparison.OrdinalIgnoreCase)
                                                  => new Attempt(Outcome.NextModel, null, status, detail),
                _ when status >= 500              => new Attempt(Outcome.Retry, null, status, detail),
                _                                 => new Attempt(Outcome.Fatal, null, status, detail)                // 400/401/403
            };
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            // A timeout rarely clears up on the same model within seconds; move on.
            return new Attempt(Outcome.NextModel, null, null, $"No answer within {_options.TimeoutSeconds}s");
        }
        catch (HttpRequestException ex)
        {
            return new Attempt(Outcome.Retry, null, null, $"Network error: {ex.Message}");
        }
    }

    private static JsonObject BuildBody(string systemInstruction, IReadOnlyList<ChatTurn> turns, bool jsonOutput) => new()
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

    private static string? ExtractText(string raw)
    {
        try
        {
            using var doc = JsonDocument.Parse(raw);
            if (!doc.RootElement.TryGetProperty("candidates", out var candidates) || candidates.GetArrayLength() == 0)
                return null;
            var first = candidates[0];
            if (!first.TryGetProperty("content", out var content) || !content.TryGetProperty("parts", out var parts))
                return null;

            // Skip "thought" parts some models can return; keep only the answer text.
            return string.Concat(parts.EnumerateArray()
                .Where(p => p.TryGetProperty("text", out _)
                         && !(p.TryGetProperty("thought", out var th) && th.ValueKind == JsonValueKind.True))
                .Select(p => p.GetProperty("text").GetString()));
        }
        catch (JsonException)
        {
            return null;
        }
    }

    /// <summary>Pulls error.message out of Google's error JSON, or a short slice of the raw body.</summary>
    private static string ErrorMessage(string raw)
    {
        try
        {
            using var doc = JsonDocument.Parse(raw);
            if (doc.RootElement.TryGetProperty("error", out var err) && err.TryGetProperty("message", out var msg))
                return msg.GetString() ?? raw;
        }
        catch (JsonException) { /* not JSON */ }
        return raw.Length > 300 ? raw[..300] + "…" : raw;
    }
}
