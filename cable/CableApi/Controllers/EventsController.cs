using CableApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace CableApi.Controllers;

[ApiController]
[Route("api/events")]
public class EventsController(CableReadService readService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List(
        [FromQuery] string? cityCode,
        [FromQuery] string? from,
        [FromQuery] string? to,
        CancellationToken cancellationToken)
    {
        DateOnly? fromDate = null;
        DateOnly? toDate = null;
        if (!string.IsNullOrWhiteSpace(from) && DateOnly.TryParse(from.Trim(), out var f))
            fromDate = f;
        if (!string.IsNullOrWhiteSpace(to) && DateOnly.TryParse(to.Trim(), out var t))
            toDate = t;

        var events = await readService.GetEventsAsync(cityCode, fromDate, toDate, cancellationToken);
        return Ok(events);
    }
}
