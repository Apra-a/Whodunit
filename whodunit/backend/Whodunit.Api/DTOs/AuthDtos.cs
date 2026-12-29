using System.ComponentModel.DataAnnotations;

namespace Whodunit.Api.DTOs;

public record RegisterRequest(
    [Required, StringLength(40, MinimumLength = 3)] string Username,
    [Required, StringLength(100, MinimumLength = 6)] string Password);

public record LoginRequest(
    [Required] string Username,
    [Required] string Password);

public record AuthResponse(string Token, string Username);
