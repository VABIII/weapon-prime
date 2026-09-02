#!/usr/bin/env node

// Script to generate a fresh event master JSON file with all scraped data
// Usage: npx tsx scripts/generate-event-master.ts

import { chromium } from 'playwright';
import { VenueScraper, VENUE_CONFIGS, VenueEvent } from '../src/venue-scrapers';
import { writeFileSync } from 'fs';
import { join } from 'path';

interface EventMasterData {
  totalItems: number;
  venue: string;
  items: VenueEvent[];
}

async function generateEventMaster() {
  console.log('🚀 Starting event master generation...');
  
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
    
    // Create the master data structure matching your format
    const masterData: EventMasterData = {
      totalItems: allEvents.length,
      venue: "all_venues",
      items: allEvents
    };
    
    // Generate filename with current date
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `all_venues_events_${timestamp}.json`;
    const filepath = join(process.cwd(), 'data', filename);
    
    // Ensure data directory exists
    const fs = require('fs');
    const dataDir = join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // Write the master JSON file
    writeFileSync(filepath, JSON.stringify(masterData, null, 2));
    
    console.log(`\n🎉 Event master generation completed successfully!`);
    console.log(`📁 Master file saved to: ${filepath}`);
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
    
    // Display date format verification
    console.log('\n📅 Date format verification:');
    const uniqueDateFormats = new Set(allEvents.map(event => event.eventDate));
    console.log(`  Found ${uniqueDateFormats.size} unique date formats:`);
    Array.from(uniqueDateFormats).slice(0, 5).forEach(format => {
      console.log(`    - "${format}"`);
    });
    
    return {
      success: true,
      filepath,
      totalEvents: allEvents.length,
      venueStats
    };
    
  } catch (error) {
    console.error('❌ Critical error during master generation:', error);
    return {
      success: false,
      error: error.message
    };
  } finally {
    await browser.close();
    console.log('🏁 Browser closed. Master generation session completed!');
  }
}

// Run the master generator
if (require.main === module) {
  generateEventMaster()
    .then(result => {
      if (result.success) {
        console.log(`\n✨ Event master file ready for use!`);
        process.exit(0);
      } else {
        console.error(`\n💥 Failed to generate event master: ${result.error}`);
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('💥 Unexpected error:', error);
      process.exit(1);
    });
}

export { generateEventMaster };
