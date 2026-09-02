using CableApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace CableApi.Controllers;

[ApiController]
[Route("api/venues")]
public class VenuesController(CableReadService readService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? cityCode, CancellationToken cancellationToken)
    {
        var venues = await readService.GetVenuesAsync(cityCode, cancellationToken);
        return Ok(venues);
    }
}
