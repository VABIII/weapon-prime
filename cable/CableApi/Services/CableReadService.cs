using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public class CableReadService(CableDbContext db)
{
    public async Task<List<CityDto>> GetCitiesAsync(CancellationToken cancellationToken = default)
    {
        return await db.VenueCityCodes
            .AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.VenueCityCodeId)
            .Select(c => new CityDto
            {
                CityCodeId = (int)c.VenueCityCodeId,
                CityCode = c.VenueCityCode,
                CityName = c.VenueCityName,
                IsActive = c.IsActive
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<List<VenueListItemDto>> GetVenuesAsync(string? cityCode, CancellationToken cancellationToken = default)
    {
        var q = db.Venues
            .AsNoTracking()
            .Include(v => v.VenueCityCode)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(cityCode))
        {
            var code = cityCode.Trim().ToUpperInvariant();
            q = q.Where(v => v.VenueCityCode.VenueCityCode == code);
        }

        return await q
            .OrderBy(v => v.VenueName)
            .Select(v => new VenueListItemDto
            {
                VenueGuid = v.VenueGuid,
                VenueName = v.VenueName,
                CityCode = v.VenueCityCode.VenueCityCode,
                Phone = v.VenuePhone,
                ImageSrc = v.VenueImgSrc,
                ImageAlt = v.VenueImgAlt
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<List<EventListItemDto>> GetEventsAsync(
        string? cityCode,
        DateOnly? from,
        DateOnly? to,
        CancellationToken cancellationToken = default)
    {
        var q = db.Events
            .AsNoTracking()
            .Include(e => e.Venue)
            .ThenInclude(v => v!.VenueCityCode)
            .Where(e => e.VenueId != null)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(cityCode))
        {
            var code = cityCode.Trim().ToUpperInvariant();
            q = q.Where(e => e.Venue!.VenueCityCode.VenueCityCode == code);
        }

        if (from.HasValue)
            q = q.Where(e => e.EventDate >= from);
        if (to.HasValue)
            q = q.Where(e => e.EventDate <= to);

        var rows = await q
            .OrderBy(e => e.EventDate)
            .ThenBy(e => e.EventTime)
            .ToListAsync(cancellationToken);

        return rows.Select(e => new EventListItemDto
        {
            EventId = e.EventId,
            VenueGuid = e.Venue!.VenueGuid,
            VenueName = e.Venue.VenueName,
            CityCode = e.Venue.VenueCityCode.VenueCityCode,
            EventArtist = e.EventArtist,
            EventDate = e.EventDate?.ToString("yyyy-MM-dd"),
            EventTime = e.EventTime?.ToString("HH:mm:ss"),
            EventLink = e.EventLink,
            EventImgSrc = e.EventImgSrc
        }).ToList();
    }
}
