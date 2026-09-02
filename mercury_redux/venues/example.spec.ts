// @ts-check
import { test, expect } from '@playwright/test';
import { VenueScraper, scrapeVenue, VENUE_CONFIGS } from '../src/venue-scrapers';
import { saveScrapedData } from '../src/database-helpers';

test('caverns venue scraping with advanced scraper', async ({ page }) => {
  // Use the advanced VenueScraper class
  const scraper = new VenueScraper(page, VENUE_CONFIGS.caverns);
  const events = await scraper.scrapeWithRetry();
  
  // Get statistics
  scraper.getEventStats(events);
  
  // Verify we got some events
  expect(events.length).toBeGreaterThan(0);
});

test('basic element extraction methods', async ({ page }) => {
  await page.goto('https://www.thecaverns.com/shows');

  // Wait for content to load
  await page.waitForSelector('.eventColl-item', { timeout: 10000 });

  // Method 1: Using locator with CSS selector
  const elements = page.locator('.eventColl-item');
  const count = await elements.count();
  console.log(`Found ${count} elements with class 'eventColl-item'`);

  // Method 2: Using $$ to get ElementHandle array
  const elementHandles = await page.$$('.eventColl-item');
  console.log(`Found ${elementHandles.length} elements using $$`);

  // Method 3: Using locator().all() (recommended)
  const allElements = await page.locator('.eventColl-item').all();
  console.log(`Found ${allElements.length} elements using all()`);

  // Method 4: Extract data directly using evaluateAll
  const textContents = await page.locator('.eventColl-item').evaluateAll(elements => 
    elements.map(el => el.textContent?.trim()).filter(text => text)
  );
  console.log('Text contents preview:', textContents.slice(0, 3));

  // Iterate through elements and get their properties
  for (let i = 0; i < Math.min(count, 5); i++) {
    const element = elements.nth(i);
    const text = await element.textContent();
    const isVisible = await element.isVisible();
    console.log(`Event ${i + 1}: "${text?.substring(0, 100)}..." - Visible: ${isVisible}`);
  }
});

test('simple venue scraping using utility function', async ({ page }) => {
  // Use the simple utility function
  const events = await scrapeVenue(page, 'caverns');
  
  // Verify we got some events
  expect(events.length).toBeGreaterThan(0);
  
  // Log some sample events
  console.log('🎪 Sample events:');
  events.slice(0, 3).forEach((event, index) => {
    console.log(`  ${index}: ${event.eventArtist} - ${event.eventDate}`);
  });
});

test('signal venue scraping with link collection', async ({ page }) => {
  const scraper = new VenueScraper(page, VENUE_CONFIGS.signal);
  const events = await scraper.scrapeWithRetry();
  
  // Get statistics
  scraper.getEventStats(events);
  
  // Verify we got some events
  expect(events.length).toBeGreaterThan(0);
  
  // Log sample events
  console.log('🎪 Sample Signal events:');
  events.slice(0, 3).forEach((event, index) => {
    console.log(`  ${index}: ${event.eventArtist} - ${event.eventDate}`);
  });
});

test('tivoli venue scraping with link collection', async ({ page }) => {
  const scraper = new VenueScraper(page, VENUE_CONFIGS.tivoli);
  const events = await scraper.scrapeWithRetry();
  
  // Get statistics
  scraper.getEventStats(events);
  
  // Verify we got some events
  expect(events.length).toBeGreaterThan(0);
  
  // Log sample events
  console.log('🎪 Sample Tivoli events:');
  events.slice(0, 3).forEach((event, index) => {
    console.log(`  ${index}: ${event.eventArtist} - ${event.eventDate}`);
  });
});

test('barrelhouse venue scraping with link collection', async ({ page }) => {
  const scraper = new VenueScraper(page, VENUE_CONFIGS.barrelhouse);
  const events = await scraper.scrapeWithRetry();
  
  // Get statistics
  scraper.getEventStats(events);
  
  // Verify we got some events
  expect(events.length).toBeGreaterThan(0);
  
  // Log sample events
  console.log('🎪 Sample Barrelhouse events:');
  events.slice(0, 3).forEach((event, index) => {
    console.log(`  ${index}: ${event.eventArtist} - ${event.eventDate}`);
  });
});

test('all venues scraping comparison', async ({ page }) => {
  const results: Record<string, any> = {};
  
  // Test each venue
  const venues = ['caverns', 'signal', 'tivoli', 'barrelhouse'] as const;
  
  for (const venue of venues) {
    try {
      console.log(`\n🎵 Testing ${venue} venue...`);
      const scraper = new VenueScraper(page, VENUE_CONFIGS[venue]);
      const events = await scraper.scrapeWithRetry();
      
      results[venue] = {
        count: events.length,
        strategy: VENUE_CONFIGS[venue].scrapingStrategy,
        sampleEvents: events.slice(0, 2)
      };
      
      console.log(`✅ ${venue}: ${events.length} events`);
    } catch (error) {
      console.log(`❌ ${venue}: Error - ${error}`);
      results[venue] = { error: error.message };
    }
  }
  
  // Log summary
  console.log('\n📊 Venue Scraping Summary:');
  Object.entries(results).forEach(([venue, data]) => {
    if (data.error) {
      console.log(`  ${venue}: ❌ ${data.error}`);
    } else {
      console.log(`  ${venue}: ✅ ${data.count} events (${data.strategy})`);
    }
  });
  
  // Verify at least one venue worked
  const successfulVenues = Object.values(results).filter(r => !r.error && r.count > 0);
  expect(successfulVenues.length).toBeGreaterThan(0);
});
