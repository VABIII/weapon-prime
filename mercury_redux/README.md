# mercury_redux - Venue Event Scraper

A comprehensive web scraping solution built with Playwright for extracting event data from venue websites with infinite scroll pagination and multiple database storage options.

## 🎯 Features

- **Infinite Scroll Pagination**: Automatically handles websites that load content as you scroll
- **Multiple Database Support**: SQLite, PostgreSQL, MongoDB, JSON, and CSV
- **Robust Error Handling**: Retry logic and graceful error recovery
- **Comprehensive Data Extraction**: Title, date, location, price, links, descriptions, and images
- **Data Validation**: Quality checks and statistics reporting
- **Configurable**: Easy to add new venues and customize scraping behavior
- **Git Auto-Commit**: Automatically commit scraped data to external git repositories

## 🚀 Quick Start

### Installation

```bash
# Install dependencies
npm install

# Install Playwright browsers
npm run install:browsers
```

### Basic Usage

```bash
# Scrape The Caverns venue
npm run scrape:caverns

# Run all scraping tests
npm run scrape:all

# Run specific test categories
npm run test:caverns
npm run test:validation
```

## 📁 Project Structure

```
mercury_redux/
├── src/
│   ├── config.ts              # Configuration settings
│   ├── database-helpers.ts    # Database connection utilities
│   └── venue-scraper.ts       # Main scraping logic
├── venues/
│   └── example.spec.ts        # Playwright test specifications
├── data/                      # Generated data files (created automatically)
├── playwright.config.ts       # Playwright configuration
└── package.json
```

## 🎵 Supported Venues

Currently configured for:
- **The Caverns** (`caverns`) - https://www.thecaverns.com/shows (Infinite Scroll)
- **The Signal** (`signal`) - https://www.thesignaltn.com/tickets (Link Collection)
- **Tivoli Theatre** (`tivoli`) - https://tivolichattanooga.com/upcoming-events (Link Collection)
- **Barrelhouse Ballroom** (`barrelhouse`) - https://www.barrelhouseballroom.com/shows-3 (Link Collection)

## 💾 Data Storage Options

The scraper supports multiple storage methods:

### 1. JSON Files (Default)
- Saves to `./data/` directory
- Includes metadata and timestamps
- Easy to read and process

### 2. CSV Files
- Excel-friendly format
- Includes all event fields
- Great for data analysis

### 3. SQLite Database
- File-based database
- No server setup required
- Good for local development

### 4. PostgreSQL
- Production-ready database
- Requires PostgreSQL server
- Handles large datasets efficiently

### 5. MongoDB
- NoSQL database
- Flexible schema
- Good for unstructured data

## 🔧 Configuration

### Environment Variables

Create a `.env` file for database connections:

```env
# PostgreSQL
DB_HOST=localhost
DB_PORT=5433
DB_NAME=scraped_venues
DB_USER=your_username
DB_PASSWORD=your_password

# MongoDB
MONGODB_URI=mongodb://localhost:27017

# Git Auto-Commit (Optional)
EXTERNAL_GIT_REPO_PATH=/path/to/your/external/repo
GIT_AUTO_COMMIT=true
GIT_AUTO_PUSH=false
GIT_BRANCH=main
GIT_AUTHOR_NAME=Your Name
GIT_AUTHOR_EMAIL=your.email@example.com
```

**Quick Setup:**
1. Set `EXTERNAL_GIT_REPO_PATH` to your external repository path
2. Set `GIT_AUTO_COMMIT=true` to enable
3. Optionally set `GIT_AUTO_PUSH=true` to automatically push commits

### Adding New Venues

1. Update `src/config.ts` with venue configuration:

```typescript
VENUES: {
  newVenue: {
    name: 'New Venue Name',
    baseUrl: 'https://example.com/events',
    eventSelector: '.event-item',
    maxScrollAttempts: 15,
    scrollDelay: 2000,
    retryAttempts: 3,
    saveMethods: ['json', 'csv']
  }
}
```

2. Add the venue to `src/venue-scraper.ts`:

```typescript
export const VENUE_CONFIGS = {
  // ... existing venues
  newVenue: {
    venueName: 'newVenue',
    baseUrl: 'https://example.com/events',
    eventSelector: '.event-item',
    maxScrollAttempts: 15,
    scrollDelay: 2000
  }
};
```

## 📊 Data Output

### Event Data Structure

```typescript
interface VenueEvent {
  eventVenue: string;
  eventArtist: string;
  eventDate: string;
  eventLink: string;
  eventTime: string;
  eventImgSrc: string;
  // Additional fields for internal use
  index?: number;
  description?: string;
  price?: string;
  rawText?: string;
  scrapedAt?: string;
}
```

### Sample Output

```json
{
  "scrapedAt": "2024-01-15T10:30:00.000Z",
  "totalItems": 25,
  "venue": "caverns",
  "source": "https://www.thecaverns.com/shows",
  "items": [
    {
      "eventVenue": "The Caverns",
      "eventArtist": "JASON BOLAND & THE STRAGGLERS - THE LAST KINGS OF BABYLON TOUR",
      "eventDate": "10/24/2025",
      "eventLink": "https://www.thecaverns.com/tickets/jason-boland-and-the-stragglers",
      "eventTime": "8:00 PM",
      "eventImgSrc": "https://images.squarespace-cdn.com/content/v1/63dbff5ff3b011521c76be22/1755556935686-FO1EYVAI5JSHQ2TORCMF/Jason+Boland+%26+The+Stragglers+-+Ticketing.jpg",
      "index": 1,
      "scrapedAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

## 🧪 Testing

### Available Test Commands

```bash
# Run all tests
npm test

# Run specific test categories
npm run test:caverns
npm run test:scraping
npm run test:validation

# Run scraping with specific venue
npm run scrape:caverns
```

### Cable API (ingest)

Mercury posts normalized events to **Cable** (`POST /api/ingest/events`). Configure:

- `CABLE_BASE_URL` (default `http://localhost:5265`)
- `CABLE_INGEST_URL` (optional override)
- `CABLE_INGEST_API_KEY` (must match Cable `Cable:IngestApiKey` when set)

See [cable/docs/05-mercury-integration.md](../cable/docs/05-mercury-integration.md).

### Mercury Orchestrator Commands (Python Translation)

```bash
# Run main orchestrator (scrapes all venues and sends to Cable)
npm run mercury:main

# Scrape individual venues
npm run mercury:signal
npm run mercury:tivoli
npm run mercury:caverns
npm run mercury:barrelhouse

# Test individual venues
npm run test:signal
npm run test:tivoli
npm run test:caverns
npm run test:barrelhouse

# Run individual venue services (matches Python services)
npm run barrelhouse:service
```

### Test Types

1. **Basic Element Extraction**: Tests different Playwright methods for finding elements
2. **Advanced Scraper**: Uses the VenueScraper class with full functionality
3. **Simple Utility**: Tests the simple scrapeVenue function
4. **Data Validation**: Validates data quality and completeness

## 🔍 Monitoring and Debugging

### Console Output

The scraper provides detailed console output:

```
🎵 Starting caverns venue scraping with infinite scroll...
📜 Scroll 1: Found 12 events (12 new)
📜 Scroll 2: Found 24 events (12 new)
✅ No new events loaded - pagination complete!
🎯 Extracting detailed event information...
🎉 Total events collected: 24
🎪 First 3 events:
  1: Concert Event - March 15, 2024
  2: Another Event - March 20, 2024
  3: Third Event - March 25, 2024
📊 Event Statistics:
  Total Events: 24
  With Titles: 24 (100%)
  With Dates: 24 (100%)
  With Prices: 20 (83%)
  With Links: 24 (100%)
💾 Saved 24 items to ./data/caverns_events_2024-01-15.json
📊 Also saved as CSV: ./data/caverns_events_2024-01-15.csv
```

### Data Quality Reports

The scraper automatically generates data quality statistics:

- Total events found
- Events with complete titles
- Events with valid dates
- Events with price information
- Events with links
- Events with images
- Events with descriptions

## 🛠️ Troubleshooting

### Common Issues

1. **No events found**: Check if the CSS selector is correct
2. **Infinite scroll not working**: Adjust scroll delay or max attempts
3. **Database connection errors**: Verify environment variables
4. **Timeout errors**: Increase timeout values in configuration

### Debug Mode

Enable debug logging by setting:

```bash
DEBUG=playwright:*
npm run scrape:caverns
```

## 📈 Performance Tips

1. **Adjust scroll delays** based on website performance
2. **Limit max scroll attempts** for faster testing
3. **Use appropriate database** for your data volume
4. **Enable retry logic** for unreliable networks
5. **Monitor data quality** to ensure good results

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Add your venue configuration
4. Test thoroughly
5. Submit a pull request

## 📄 License

ISC License - see package.json for details

## 🆘 Support

For issues and questions:
1. Check the console output for error messages
2. Verify your configuration settings
3. Test with a simple venue first
4. Check Playwright documentation for browser issues
