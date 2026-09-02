using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public class EventIngestService(CableDbContext db, ILogger<EventIngestService> logger)
{
    public async Task<EventIngestResponseDto> IngestAsync(
        EventIngestBatchDto batch,
        CancellationToken cancellationToken = default)
    {
        if (!string.IsNullOrWhiteSpace(batch.IdempotencyKey))
        {
            var existingBatch = await db.IngestBatches
                .FirstOrDefaultAsync(b => b.IdempotencyKey == batch.IdempotencyKey, cancellationToken);
            if (existingBatch != null)
            {
                return new EventIngestResponseDto
                {
                    IngestBatchId = existingBatch.IngestBatchId,
                    Created = existingBatch.CreatedCount,
                    Updated = existingBatch.UpdatedCount,
                    Skipped = 0,
                    Errors = existingBatch.ErrorCount > 0
                        ? [new EventIngestErrorDto { Index = -1, Message = $"{existingBatch.ErrorCount} errors in original batch" }]
                        : []
                };
            }
        }

        var response = new EventIngestResponseDto();
        if (batch.Events.Count == 0)
        {
            response.IngestBatchId = await PersistBatchAsync(batch, response, cancellationToken);
            return response;
        }

        for (var i = 0; i < batch.Events.Count; i++)
        {
            var item = batch.Events[i];
            try
            {
                var venue = await db.Venues
                    .FirstOrDefaultAsync(v => v.VenueGuid == item.VenueGuid, cancellationToken);
                if (venue == null)
                {
                    response.Errors.Add(new EventIngestErrorDto
                    {
                        Index = i,
                        Message = "Venue not found for venueGuid"
                    });
                    continue;
                }

                if (!TryParseDate(item.EventDate, out var eventDate))
                {
                    response.Errors.Add(new EventIngestErrorDto
                    {
                        Index = i,
                        Message = "Invalid or missing eventDate (expected yyyy-MM-dd)"
                    });
                    continue;
                }

                TimeOnly? eventTime = null;
                if (!string.IsNullOrWhiteSpace(item.EventTime))
                {
                    if (!TimeOnly.TryParse(item.EventTime.Trim(), out var parsed))
                    {
                        response.Errors.Add(new EventIngestErrorDto
                        {
                            Index = i,
                            Message = "Invalid eventTime (use HH:mm or HH:mm:ss)"
                        });
                        continue;
                    }

                    eventTime = parsed;
                }

                var venueId = venue.VenueId;
                var link = item.EventLink?.Trim() ?? "";
                var artist = item.EventArtist?.Trim() ?? "";

                Events? existing = null;
                if (link.Length > 0)
                {
                    existing = await db.Events.FirstOrDefaultAsync(
                        e => e.VenueId == venueId && e.EventLink != null && e.EventLink.Trim() == link,
                        cancellationToken);
                }
                else
                {
                    existing = await db.Events.FirstOrDefaultAsync(
                        e => e.VenueId == venueId
                             && e.EventDate == eventDate
                             && e.EventArtist != null
                             && e.EventArtist.Trim() == artist,
                        cancellationToken);
                }

                if (existing != null)
                {
                    existing.EventArtist = string.IsNullOrEmpty(artist) ? existing.EventArtist : item.EventArtist;
                    existing.EventDate = eventDate;
                    existing.EventTime = eventTime;
                    existing.EventLink = string.IsNullOrEmpty(link) ? existing.EventLink : item.EventLink?.Trim();
                    existing.EventImgSrc = item.EventImgSrc ?? existing.EventImgSrc;
                    existing.CreateDate = DateTime.UtcNow;
                    response.Updated++;
                }
                else
                {
                    db.Events.Add(new Events
                    {
                        VenueId = venueId,
                        EventArtist = string.IsNullOrEmpty(artist) ? null : item.EventArtist,
                        EventDate = eventDate,
                        EventTime = eventTime,
                        EventLink = string.IsNullOrEmpty(link) ? null : link,
                        EventImgSrc = item.EventImgSrc,
                        CreateDate = DateTime.UtcNow
                    });
                    response.Created++;
                }

                venue.LastScrapeAt = DateTime.UtcNow;
                venue.LastSuccessAt = DateTime.UtcNow;
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Ingest failed at index {Index}", i);
                response.Errors.Add(new EventIngestErrorDto
                {
                    Index = i,
                    Message = ex.Message
                });
            }
        }

        if (batch.ScrapeRunId.HasValue)
        {
            var scrapeRun = await db.ScrapeRuns
                .FirstOrDefaultAsync(s => s.ScrapeRunId == batch.ScrapeRunId, cancellationToken);
            if (scrapeRun != null)
            {
                scrapeRun.EventsFound += response.Created + response.Updated;
                scrapeRun.CompletedAt = DateTime.UtcNow;
                scrapeRun.Status = response.Errors.Count == 0 ? "success" : "partial";
            }
        }

        response.IngestBatchId = await PersistBatchAsync(batch, response, cancellationToken);
        return response;
    }

    private async Task<Guid> PersistBatchAsync(
        EventIngestBatchDto batch,
        EventIngestResponseDto response,
        CancellationToken cancellationToken)
    {
        var ingestBatch = new IngestBatch
        {
            ScrapeRunId = batch.ScrapeRunId,
            IdempotencyKey = string.IsNullOrWhiteSpace(batch.IdempotencyKey) ? null : batch.IdempotencyKey.Trim(),
            CreatedCount = response.Created,
            UpdatedCount = response.Updated,
            ErrorCount = response.Errors.Count
        };
        db.IngestBatches.Add(ingestBatch);
        await db.SaveChangesAsync(cancellationToken);
        return ingestBatch.IngestBatchId;
    }

    private static bool TryParseDate(string? s, out DateOnly date)
    {
        date = default;
        if (string.IsNullOrWhiteSpace(s))
            return false;
        return DateOnly.TryParse(s.Trim(), out date);
    }
}
