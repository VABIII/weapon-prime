using CableApi.Filters;
using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Controllers;

[ApiController]
[Route("api/ops")]
[ServiceFilter(typeof(RequireIngestAuthorizationFilter))]
public class OpsController(CableDbContext db) : ControllerBase
{
    [HttpPost("scrape-runs")]
    public async Task<ActionResult<ScrapeRunCreatedDto>> StartScrapeRun(
        [FromBody] StartScrapeRunRequestDto request,
        CancellationToken cancellationToken)
    {
        var run = new ScrapeRun
        {
            VenueGuid = request.VenueGuid,
            Status = "running",
            StartedAt = DateTime.UtcNow
        };
        db.ScrapeRuns.Add(run);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new ScrapeRunCreatedDto { ScrapeRunId = run.ScrapeRunId });
    }

    [HttpPatch("scrape-runs/{scrapeRunId:guid}/complete")]
    public async Task<IActionResult> CompleteScrapeRun(
        Guid scrapeRunId,
        [FromBody] CompleteScrapeRunRequestDto request,
        CancellationToken cancellationToken)
    {
        var run = await db.ScrapeRuns.FirstOrDefaultAsync(s => s.ScrapeRunId == scrapeRunId, cancellationToken);
        if (run == null) return NotFound();

        run.CompletedAt = DateTime.UtcNow;
        run.EventsFound = request.EventsFound;
        run.Status = request.Status ?? "success";
        run.ErrorMessage = request.ErrorMessage;
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
