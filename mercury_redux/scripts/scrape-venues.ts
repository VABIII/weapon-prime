#!/usr/bin/env node

// Example script to run venue scraping outside of Playwright tests
// Usage: npx tsx scripts/scrape-venues.ts

import { chromium } from 'playwright';
import { VenueScraper, VENUE_CONFIGS } from '../src/venue-scrapers';

async function scrapeVenues() {
  console.log('🚀 Starting venue scraping...');
  
  // Launch browser
  const browser = await chromium.launch({ 
    headless: true, // Set to false to see the browser in action
    slowMo: 1000   // Slow down actions for better visibility
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  });
  
  const page = await context.newPage();
  
  try {
    // Scrape The Caverns
    console.log('🎵 Scraping The Caverns...');
    const cavernsScraper = new VenueScraper(page, VENUE_CONFIGS.caverns);
    const cavernsEvents = await cavernsScraper.scrapeWithRetry();
    
    // Get statistics
    cavernsScraper.getEventStats(cavernsEvents);
    
    console.log(`✅ Successfully scraped ${cavernsEvents.length} events from The Caverns`);
    
    // Log sample events
    console.log('\n🎪 Sample events:');
    cavernsEvents.slice(0, 5).forEach((event, index) => {
      console.log(`  ${index + 1}: ${event.eventArtist} - ${event.eventDate}`);
    });
    
  } catch (error) {
    console.error('❌ Error during scraping:', error);
  } finally {
    await browser.close();
    console.log('🏁 Scraping completed!');
  }
}

// Run the scraper
if (require.main === module) {
  scrapeVenues().catch(console.error);
}

export { scrapeVenues };
