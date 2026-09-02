using CableApi.Auth;
using CableApi.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace CableApi.Filters;

/// <summary>
/// Allows ingest when JWT has ingest:write, valid X-Cable-Ingest-Key, or Development with no key configured.
/// </summary>
public class RequireIngestAuthorizationFilter(
    IConfiguration configuration,
    IWebHostEnvironment environment) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (context.HttpContext.User.Identity?.IsAuthenticated == true &&
            AuthService.UserHasScope(context.HttpContext.User, CableScopes.IngestWrite))
        {
            await next();
            return;
        }

        var expected = configuration["Cable:IngestApiKey"];
        if (!string.IsNullOrEmpty(expected))
        {
            if (context.HttpContext.Request.Headers.TryGetValue("X-Cable-Ingest-Key", out var provided) &&
                string.Equals(provided.ToString(), expected, StringComparison.Ordinal))
            {
                await next();
                return;
            }

            context.Result = new UnauthorizedObjectResult(new { error = "Invalid or missing ingest credentials" });
            return;
        }

        if (environment.IsDevelopment())
        {
            await next();
            return;
        }

        context.Result = new UnauthorizedObjectResult(new { error = "Ingest API key is not configured" });
    }
}
