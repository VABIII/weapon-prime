# Venue Scrapers Directory Structure

The `src/venue-scrapers/` directory has been restructured into individual files for better organization and maintainability.

## Directory Structure

```
src/venue-scrapers/
├── index.ts          # Main entry point with unified VenueScraper class
├── types.ts          # TypeScript interfaces and types
├── base.ts           # Base abstract class with common functionality
├── tivoli.ts         # Tivoli Theatre scraper
├── caverns.ts        # The Caverns scraper
├── signal.ts         # The Signal scraper
└── barrelhouse.ts    # Barrelhouse Ballroom scraper
```

## File Contents

### `index.ts`
- Main entry point that exports all venue scraper classes
- Contains the legacy `VenueScraper` class for backward compatibility
- Exports `VENUE_CONFIGS` and utility functions
- Routes to appropriate scraper based on venue name

### `types.ts`
- `VenueEvent` interface - defines the structure of scraped event data
- `ScrapingConfig` interface - defines configuration options
- `VenueScraperBase` interface - defines the base scraper contract

### `base.ts`
- Abstract `BaseVenueScraper` class with common functionality
- Date range expansion logic
- Year determination logic
- Data cleaning and validation
- Statistics generation
- Retry logic

### Individual Venue Scrapers
Each venue has its own dedicated scraper class:

#### `tivoli.ts` - TivoliScraper
- Link collection strategy
- Fresh browser context approach
- Tivoli-specific CSS selectors
- Image extraction from style attributes

#### `caverns.ts` - CavernsScraper
- Hybrid approach (infinite scroll + fresh contexts)
- Caverns-specific date cleaning
- Description extraction
- Special date formatting

#### `signal.ts` - SignalScraper
- Link collection strategy
- Signal-specific selectors
- Multiple image selector fallbacks

#### `barrelhouse.ts` - BarrelhouseScraper
- Link collection strategy
- Barrelhouse-specific selectors
- Basic event data extraction

## Key Benefits

1. **Modularity**: Each venue scraper is isolated and can be modified independently
2. **Maintainability**: Easier to debug and update specific venue logic
3. **Extensibility**: Simple to add new venues by creating new scraper classes
4. **Code Reuse**: Common functionality is shared through the base class
5. **Backward Compatibility**: Existing code continues to work unchanged

## Usage

The restructured scrapers maintain full backward compatibility:

```typescript
// Existing code continues to work
import { VenueScraper, VENUE_CONFIGS } from './venue-scrapers';

const scraper = new VenueScraper(page, VENUE_CONFIGS.tivoli);
const events = await scraper.scrapeWithRetry();
```

Or use individual scrapers directly:

```typescript
import { TivoliScraper } from './venue-scrapers/tivoli';

const scraper = new TivoliScraper(page, config);
const events = await scraper.scrape();
```

## Migration Notes

- The old `src/venue-scraper.ts` file has been removed
- All imports should now use `'./venue-scrapers'` instead of `'./venue-scraper'`
- The API remains exactly the same for existing code
- New venues can be added by extending `BaseVenueScraper` and implementing the `scrape()` method
