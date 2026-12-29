using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly ITokenService _tokens;

    public AuthService(IUserRepository users, ITokenService tokens)
    {
        _users = users;
        _tokens = tokens;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var username = request.Username.Trim();
        if (await _users.UsernameExistsAsync(username, ct))
            throw new ConflictException("That username is taken. Pick another one.");

        var user = new User
        {
            Username = username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
        };
        await _users.AddAsync(user, ct);
        await _users.SaveChangesAsync(ct);

        return new AuthResponse(_tokens.CreateToken(user), user.Username);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await _users.GetByUsernameAsync(request.Username.Trim(), ct);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            throw new AppException("Wrong username or password.", StatusCodes.Status401Unauthorized);

        return new AuthResponse(_tokens.CreateToken(user), user.Username);
    }
}
