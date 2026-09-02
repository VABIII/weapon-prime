#!/usr/bin/env node

// Script to run all venue scrapers and save results to selected databases
// Usage:
//   npx tsx scripts/scrape-all-venues.ts                    # Default: JSON only
//   npx tsx scripts/scrape-all-venues.ts --db=json          # JSON only
//   npx tsx scripts/scrape-all-venues.ts --db=sqlite       # SQLite only
//   npx tsx scripts/scrape-all-venues.ts --db=json,csv,sqlite  # Multiple databases
//   npx tsx scripts/scrape-all-venues.ts --db=all           # All available databases

import { chromium } from 'playwright';
import { VenueScraper, VENUE_CONFIGS, VenueEvent } from '../src/venue-scrapers';
import { saveScrapedData } from '../src/database-helpers';
import { writeFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { CONFIG } from '../src/config';

// Parse command line arguments for database selection
function parseDatabaseArgs(): string[] {
  const args = process.argv.slice(2);
  const dbArg = args.find(arg => arg.startsWith('--db='));

  if (dbArg) {
    let databases = dbArg.split('=')[1].split(',');

    // Handle 'all' option
    if (databases.includes('all')) {
      databases = ['json', 'csv', 'sqlite', 'postgresql', 'sqlserver', 'mongodb'];
    }

    console.log(`📊 Database selection: ${databases.join(', ')}`);
    return databases;
  }

  // Default to JSON if no database specified
  console.log('📊 Database selection: json (default)');
  return ['json'];
}

async function scrapeAllVenues() {
  const selectedDatabases = parseDatabaseArgs();
  console.log('🚀 Starting comprehensive venue scraping...');

  // Launch browser
  const browser = await chromium.launch({
    headless: true,
    slowMo: 1000
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  });

  const allEvents: VenueEvent[] = [];
  const venueStats: Record<string, any> = {};

  // Define the order of venues to scrape
  const venueOrder: (keyof typeof VENUE_CONFIGS)[] = [
    'tivoli',
    'signal',
    'caverns',
    'barrelhouse',
    'barkingLegs'
  ];

  try {
    for (const venueKey of venueOrder) {
      console.log(`\n🎵 Starting ${venueKey} venue scraping...`);

      const page = await context.newPage();
      const config = VENUE_CONFIGS[venueKey];
      const scraper = new VenueScraper(page, config);

      try {
        // Scrape the venue
        const venueEvents = await scraper.scrapeWithRetry();

        // Get statistics
        const stats = scraper.getEventStats(venueEvents);
        venueStats[venueKey] = stats;

        // Add events to the combined array
        allEvents.push(...venueEvents);

        console.log(`✅ Successfully scraped ${venueEvents.length} events from ${venueKey}`);
        console.log(`📊 ${venueKey} stats:`, {
          totalEvents: stats.totalEvents,
          withArtists: stats.eventsWithArtists,
          withDates: stats.eventsWithDates,
          withTimes: stats.eventsWithTimes,
          withImages: stats.eventsWithImages
        });

        // Save venue data to selected databases
        if (venueEvents.length > 0) {
          console.log(`💾 Saving ${venueKey} data to databases: ${selectedDatabases.join(', ')}`);
          try {
            await saveScrapedData(venueEvents, venueKey, selectedDatabases);
            console.log(`✅ Successfully saved ${venueKey} data to all selected databases`);
          } catch (dbError) {
            console.error(`❌ Error saving ${venueKey} data to databases:`, dbError);
          }
        }

        // Close the page to free up resources
        await page.close();

        // Add delay between venues to be respectful
        console.log('⏳ Waiting 5 seconds before next venue...');
        await new Promise(resolve => setTimeout(resolve, 5000));

      } catch (error) {
        console.error(`❌ Error scraping ${venueKey}:`, error);
        venueStats[venueKey] = { error: error.message };

        // Close the page even if there was an error
        await page.close();
      }
    }

    // Save combined results to JSON file
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `all_venues_events_${timestamp}.json`;
    const filepath = join(process.cwd(), 'data', filename);

    const outputData = {
      metadata: {
        scrapedAt: new Date().toISOString(),
        totalEvents: allEvents.length,
        venuesScraped: venueOrder.length,
        venueStats: venueStats
      },
      events: allEvents
    };

    // Ensure data directory exists
    const fs = require('fs');
    const dataDir = join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Write the combined JSON file
    writeFileSync(filepath, JSON.stringify(outputData, null, 2));

    // Save combined results to selected databases
    if (allEvents.length > 0) {
      console.log(`\n💾 Saving combined results to databases: ${selectedDatabases.join(', ')}`);
      try {
        await saveScrapedData(allEvents, 'all_venues', selectedDatabases);
        console.log(`✅ Successfully saved combined results to all selected databases`);
      } catch (dbError) {
        console.error(`❌ Error saving combined results to databases:`, dbError);
      }
    }

    console.log(`\n🎉 Scraping completed successfully!`);
    console.log(`📁 Combined results saved to: ${filepath}`);
    console.log(`📊 Total events collected: ${allEvents.length}`);

    // Display summary by venue
    console.log('\n📈 Summary by venue:');
    Object.entries(venueStats).forEach(([venue, stats]) => {
      if (stats.error) {
        console.log(`  ❌ ${venue}: Error - ${stats.error}`);
      } else {
        console.log(`  ✅ ${venue}: ${stats.totalEvents} events`);
      }
    });

    // Display sample events
    console.log('\n🎪 Sample events from all venues:');
    allEvents.slice(0, 10).forEach((event, index) => {
      console.log(`  ${index + 1}: ${event.eventArtist} - ${event.eventDate} (${event.eventVenue})`);
    });

  } catch (error) {
    console.error('❌ Critical error during scraping:', error);
  } finally {
    await browser.close();
    console.log('🏁 Browser closed. Scraping session completed!');
  }
}

// Run the scraper
if (require.main === module) {
  scrapeAllVenues().catch(console.error);
}

export { scrapeAllVenues };
