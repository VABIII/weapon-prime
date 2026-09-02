// Signal venue scraper service
// Translated from Python signal_services.py

import type { VenueEvent } from '../venue-scrapers';
import { cableService } from '../cable-service';

/**
 * Fetch Signal event links
 */
export async function fetchSignalEventLinks(): Promise<string[]> {
  const { chromium } = await import('playwright');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('https://www.thesignaltn.com/tickets');

    // Wait for content to load
    await page.waitForSelector('.eventlist-button', { timeout: 10000 });

    // Find all event buttons
    const links = await page.locator('.eventlist-button').all();
    const eventLinks: string[] = [];

    for (const link of links) {
      const href = await link.getAttribute('href');
      if (href) {
        const fullLink = href.startsWith('http') ? href : `https://www.thesignaltn.com${href}`;
        eventLinks.push(fullLink);
      }
    }

    console.log(`📋 Found ${eventLinks.length} Signal event links`);
    return eventLinks;

  } catch (error) {
    console.error('❌ Error retrieving Signal links:', error);
    return [];
  } finally {
    await browser.close();
  }
}

/**
 * Fetch Signal event data (matches Python fetch_signal_event_data)
 */
export async function fetchSignalEventData(): Promise<VenueEvent[]> {
  console.log('🎵 Starting Signal event data scraping...');

  const links = await fetchSignalEventLinks();
  const events: VenueEvent[] = [];

  if (links.length === 0) {
    console.log('⚠️ No event links found for Signal');
    return events;
  }

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();

  try {
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      console.log(`🎯 Scraping Signal event ${i + 1}/${links.length}: ${link}`);

      const page = await context.newPage();

      try {
        await page.goto(link);
        await page.waitForLoadState('networkidle');

        // Extract event data using Signal-specific selectors
        const title = await page.title();
        const date = await page.locator('.event-date').first().textContent() || '';
        const time = await page.locator('.event-time-localized-start').first().textContent() || '';

        let imageSrc = '';
        try {
          const imageElement = page.locator('/html/body/div[1]/main/article/section/div[2]/div/div/div/article/div[2]/div[1]/div/div/div[1]/div/div/figure/a/div/div/img');
          imageSrc = await imageElement.getAttribute('src') || '';
        } catch (error) {
          console.log('⚠️ Error extracting Signal image:', error);
        }

        const event: VenueEvent = {
          eventVenue: 'The Signal',
          eventArtist: title.trim(),
          eventDate: date.trim(),
          eventLink: link,
          eventTime: time.trim(),
          eventImgSrc: imageSrc.trim(),
          index: i + 1,
          scrapedAt: new Date().toISOString()
        };

        events.push(event);

      } catch (error) {
        console.log(`⚠️ Error scraping Signal event ${i + 1}:`, error);

        // Add error event
        events.push({
          eventVenue: 'The Signal',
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

    console.log(`✅ Successfully scraped ${events.length} Signal events`);

    console.log('📤 Sending Signal events to Cable...');

    try {
      await cableService.ingestVenueEvents('signal', events);
      console.log('✅ Signal events sent to Cable successfully');
    } catch (error) {
      console.error('❌ Error sending Signal events to Cable:', error);
    }

    return events;

  } finally {
    await browser.close();
  }
}

// Export for direct execution (matches Python pattern)
export default fetchSignalEventData;
