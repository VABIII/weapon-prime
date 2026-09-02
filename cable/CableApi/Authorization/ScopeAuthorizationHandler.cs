using CableApi.Auth;
using CableApi.Services;
using Microsoft.AspNetCore.Authorization;

namespace CableApi.Authorization;

public class ScopeRequirement(string scope) : IAuthorizationRequirement
{
    public string Scope { get; } = scope;
}

public class ScopeAuthorizationHandler : AuthorizationHandler<ScopeRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        ScopeRequirement requirement)
    {
        if (AuthService.UserHasScope(context.User, requirement.Scope))
            context.Succeed(requirement);
        return Task.CompletedTask;
    }
}
