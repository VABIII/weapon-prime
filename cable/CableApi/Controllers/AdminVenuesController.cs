using CableApi.Auth;
using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Controllers;

[ApiController]
[Route("api/admin/venues")]
[Authorize(Policy = CablePolicies.VenuesAutomationWrite)]
public class AdminVenuesController(CableDbContext db) : ControllerBase
{
    [HttpPatch("{venueId:int}/automation")]
    public async Task<ActionResult<VenueAutomationDto>> UpdateAutomation(
        int venueId,
        [FromBody] UpdateVenueAutomationRequestDto request,
        CancellationToken cancellationToken)
    {
        var venue = await db.Venues.FirstOrDefaultAsync(v => v.VenueId == venueId, cancellationToken);
        if (venue == null)
            return NotFound();

        if (request.IsScraperEnabled.HasValue)
            venue.IsScraperEnabled = request.IsScraperEnabled.Value;

        if (request.AutomationStatus.HasValue)
            venue.AutomationStatus = (VenueAutomationStatus)(int)request.AutomationStatus.Value;

        if (request.ScrapeFrequencyMinutes.HasValue)
            venue.ScrapeFrequencyMinutes = request.ScrapeFrequencyMinutes;

        if (request.AutomationStatus.HasValue &&
            (VenueAutomationStatus)(int)request.AutomationStatus.Value == VenueAutomationStatus.Error)
        {
            venue.IsScraperEnabled = false;
            venue.LastErrorAt = DateTime.UtcNow;
            venue.LastErrorMessage = request.LastErrorMessage ?? venue.LastErrorMessage;
        }

        await db.SaveChangesAsync(cancellationToken);

        return Ok(MapAutomation(venue));
    }

    private static VenueAutomationDto MapAutomation(Venues venue) => new()
    {
        VenueId = venue.VenueId,
        VenueGuid = venue.VenueGuid,
        IsScraperEnabled = venue.IsScraperEnabled,
        AutomationStatus = venue.AutomationStatus.ToString(),
        LastScrapeAt = venue.LastScrapeAt,
        LastSuccessAt = venue.LastSuccessAt,
        LastErrorAt = venue.LastErrorAt,
        LastErrorMessage = venue.LastErrorMessage,
        ScrapeFrequencyMinutes = venue.ScrapeFrequencyMinutes,
        NextScheduledScrapeAt = venue.NextScheduledScrapeAt
    };
}
