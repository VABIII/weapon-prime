using CableApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace CableApi.Controllers;

[ApiController]
[Route("api/cities")]
public class CitiesController(CableReadService readService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List(CancellationToken cancellationToken)
    {
        var cities = await readService.GetCitiesAsync(cancellationToken);
        return Ok(cities);
    }
}
