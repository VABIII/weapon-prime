# Event Master Generator

This script generates a fresh JSON file containing all event data from all venue scrapers, formatted as an event master file.

## Usage

```bash
# Generate a fresh event master file
npm run generate:master
```

## Output

The script creates a file named `all_venues_events_YYYY-MM-DD.json` in the `data/` directory with the following structure:

```json
{
  "totalItems": 213,
  "venue": "all_venues",
  "items": [
    {
      "eventVenue": "Soldiers and Sailors Memorial Auditorium",
      "eventArtist": "Chattanooga Symphony & Opera present Dvořák & Beach",
      "eventDate": "October 16, 2025",
      "eventLink": "https://tivolichattanooga.com/venue-event/...",
      "eventTime": "7:30 PM",
      "eventImgSrc": "https://..."
    }
  ]
}
```

## Features

- **Fresh Data**: Scrapes all venues in real-time to get the latest event information
- **Consistent Format**: All dates are normalized to "Month Day, Year" format
- **Complete Coverage**: Includes all venues: Tivoli, Signal, Caverns, Barrelhouse, and Barking Legs
- **Statistics**: Provides detailed statistics about the scraping process
- **Error Handling**: Gracefully handles errors and continues with other venues

## Venues Scraped

1. **Tivoli** - Soldiers and Sailors Memorial Auditorium & The Walker Theatre
2. **Signal** - The Signal venue
3. **Caverns** - The Caverns venue
4. **Barrelhouse** - Barrelhouse Ballroom
5. **Barking Legs** - The Barking Legs Theater

## Output Statistics

The script provides:
- Total events collected
- Events per venue
- Date format verification
- Sample events preview
- Detailed scraping statistics

## File Location

Generated files are saved to: `data/all_venues_events_YYYY-MM-DD.json`

This master file can be used as a single source of truth for all event data across all venues.
