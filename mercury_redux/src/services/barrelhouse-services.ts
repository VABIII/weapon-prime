// Barrelhouse Ballroom venue scraper
// Translated from Python barrelhouse_services.py

import type { VenueEvent } from '../venue-scrapers';
import { cableService } from '../cable-service';

/**
 * Fetch Barrelhouse event links (matches Python fetch_barrelhouse_event_links)
 */
export async function fetchBarrelhouseEventLinks(): Promise<string[]> {
  const { chromium } = await import('playwright');
  
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    await page.goto('https://www.barrelhouseballroom.com/shows-3');
    
    // Wait for content to load
    await page.waitForSelector('a[href*="ticket"]', { timeout: 10000 });
    
    // Find all ticket links
    const links = await page.locator('a[href*="ticket"]').all();
    const eventLinks: string[] = [];
    
    for (const link of links) {
      const href = await link.getAttribute('href');
      if (href) {
        const fullLink = href.startsWith('http') ? href : `https://www.barrelhouseballroom.com${href}`;
        eventLinks.push(fullLink);
      }
    }
    
    console.log(`📋 Found ${eventLinks.length} Barrelhouse event links`);
    return eventLinks;
    
  } catch (error) {
    console.error('❌ Error retrieving Barrelhouse links:', error);
    return [];
  } finally {
    await browser.close();
  }
}

/**
 * Fetch Barrelhouse event data (matches Python fetch_barrelhouse_event_data)
 */
export async function fetchBarrelhouseEventData(): Promise<VenueEvent[]> {
  console.log('🎵 Starting Barrelhouse event data scraping...');
  
  const links = await fetchBarrelhouseEventLinks();
  const events: VenueEvent[] = [];
  
  if (links.length === 0) {
    console.log('⚠️ No event links found for Barrelhouse');
    return events;
  }
  
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  
  try {
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      console.log(`🎯 Scraping Barrelhouse event ${i + 1}/${links.length}: ${link}`);
      
      const page = await context.newPage();
      
      try {
        await page.goto(link);
        await page.waitForLoadState('networkidle');
        
        // Extract event data
        const title = await page.title();
        const artist = await page.locator('h1, h2, .event-title, .artist-name').first().textContent() || '';
        const date = await page.locator('.event-date, .date, [class*="date"]').first().textContent() || '';
        const time = await page.locator('.event-time, .time, [class*="time"], [class*="doors"]').first().textContent() || '';
        
        let imageSrc = '';
        try {
          const imageElement = page.locator('img').first();
          imageSrc = await imageElement.getAttribute('src') || '';
        } catch (error) {
          console.log('⚠️ Error extracting Barrelhouse image:', error);
        }
        
        const event: VenueEvent = {
          eventVenue: 'Barrelhouse Ballroom',
          eventArtist: artist.trim() || title.trim(),
          eventDate: date.trim(),
          eventLink: link,
          eventTime: time.trim(),
          eventImgSrc: imageSrc.trim(),
          index: i + 1,
          scrapedAt: new Date().toISOString()
        };
        
        events.push(event);
        
      } catch (error) {
        console.log(`⚠️ Error scraping Barrelhouse event ${i + 1}:`, error);
        
        // Add error event
        events.push({
          eventVenue: 'Barrelhouse Ballroom',
          eventArtist: 'Error extracting artist',
          eventDate: 'Error extracting date',
          eventLink: link,
          eventTime: 'Error extracting time',
          eventImgSrc: '',
          index: i + 1,
          scrapedAt: new Date().toISOString()
        });
      } finally {
        await page.close();
      }
      
      // Add delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log(`✅ Successfully scraped ${events.length} Barrelhouse events`);
    
    console.log('📤 Sending Barrelhouse events to Cable...');

    try {
      await cableService.ingestVenueEvents('barrelhouse', events);
      console.log('✅ Barrelhouse events sent to Cable successfully');
    } catch (error) {
      console.error('❌ Error sending Barrelhouse events to Cable:', error);
    }
    
    return events;
    
  } finally {
    await browser.close();
  }
}

// Export for direct execution (matches Python pattern)
export default fetchBarrelhouseEventData;
