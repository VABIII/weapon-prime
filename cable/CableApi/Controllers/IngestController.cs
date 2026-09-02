using CableApi.Contracts;
using CableApi.Filters;
using CableApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CableApi.Controllers;

[ApiController]
[Route("api/ingest")]
public class IngestController(EventIngestService ingestService) : ControllerBase
{
    [HttpPost("events")]
    [ServiceFilter(typeof(RequireIngestAuthorizationFilter))]
    public async Task<ActionResult<EventIngestResponseDto>> PostEvents(
        [FromBody] EventIngestBatchDto? batch,
        CancellationToken cancellationToken)
    {
        if (batch?.Events == null)
            return BadRequest(new { error = "Request body must include an events array" });

        var result = await ingestService.IngestAsync(batch, cancellationToken);
        return Ok(result);
    }

    [HttpPost("events/batch")]
    [ServiceFilter(typeof(RequireIngestAuthorizationFilter))]
    public Task<ActionResult<EventIngestResponseDto>> PostEventsBatch(
        [FromBody] EventIngestBatchDto? batch,
        CancellationToken cancellationToken) =>
        PostEvents(batch, cancellationToken);
}
