namespace Whodunit.Api.AI;

public record ChatTurn(string Role, string Text); // Role: "user" or "model"

/// <summary>
/// Thin abstraction over the LLM. Agents depend on this, not on Gemini directly,
/// so you can swap in Microsoft Agent Framework's chat client (or any other model) later
/// by writing one new implementation.
/// </summary>
public interface IGeminiClient
{
    Task<string> GenerateAsync(
        string systemInstruction,
        IReadOnlyList<ChatTurn> turns,
        bool jsonOutput,
        double temperature,
        CancellationToken ct = default);
}
