// The Caverns venue scraper

import { Page } from '@playwright/test';
import { BaseVenueScraper } from './base';
import { VenueEvent, ScrapingConfig } from './types';
import { DateNormalizer } from './date-normalizer';

export class CavernsScraper extends BaseVenueScraper {
  constructor(page: Page, config: ScrapingConfig) {
    super(page, config);
  }

  /**
   * Main scraping method for Caverns using hybrid approach
   */
  async scrape(): Promise<VenueEvent[]> {
    return await this.scrapeCavernsHybrid();
  }

  /**
   * Caverns-specific hybrid approach: infinite scroll + fresh contexts
   */
  private async scrapeCavernsHybrid(): Promise<VenueEvent[]> {
    console.log(`🎵 Starting ${this.config.venueName} venue scraping with hybrid approach...`);

    await this.page.goto(this.config.baseUrl);

    // Wait for initial content to load
    await this.page.waitForSelector(this.config.eventSelector, { timeout: 10000 });

    const allEvents: VenueEvent[] = [];
    let previousItemCount = 0;
    let scrollAttempts = 0;

    // Step 1: Infinite scroll to load all events
    while (scrollAttempts < this.config.maxScrollAttempts!) {
      // Scroll to bottom of page
      await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      // Wait for new content to load
      await this.page.waitForTimeout(this.config.scrollDelay!);

      // Get current count of items
      const currentItems = await this.page.locator(this.config.eventSelector).all();
      const currentCount = currentItems.length;

      console.log(`📜 Scroll ${scrollAttempts + 1}: Found ${currentCount} events (${currentCount - previousItemCount} new)`);

      // If no new items loaded, we've reached the end
      if (currentCount === previousItemCount) {
        console.log('✅ No new events loaded - pagination complete!');
        break;
      }

      previousItemCount = currentCount;
      scrollAttempts++;
    }

    // Step 2: Extract basic event info and collect links
    console.log('🎯 Extracting event information...');
    const finalItems = await this.page.locator(this.config.eventSelector).all();

    const eventLinks: string[] = [];
    for (let i = 0; i < finalItems.length; i++) {
      const element = finalItems[i];

      // Try to find a link within the event element
      const linkElement = element.locator('a').first();
      const href = await linkElement.getAttribute('href');

      if (href) {
        const fullLink = href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
        eventLinks.push(fullLink);
      } else {
        // If no link found, create a placeholder link using the event index
        eventLinks.push(`${this.config.baseUrl}/event-${i + 1}`);
      }
    }

    console.log(`📋 Found ${eventLinks.length} event links`);

    // Step 3: Process each event with fresh browser contexts
    for (let i = 0; i < eventLinks.length; i++) {
      const link = eventLinks[i];
      console.log(`🎯 Scraping event ${i + 1}/${eventLinks.length}: ${link}`);

      // Retry logic for network and timeout errors
      let retryCount = 0;
      const maxRetries = 3;
      let event: VenueEvent | null = null;

      while (retryCount < maxRetries && !event) {
        try {
          event = await this.scrapeIndividualEventWithFreshContext(link, i + 1);
          allEvents.push(event);

          // Add delay between requests to be respectful
          await this.page.waitForTimeout(500);
        } catch (error: any) {
          retryCount++;
          const isNetworkError = error?.message?.includes('ERR_NETWORK') ||
                                error?.message?.includes('net::') ||
                                error?.name === 'TimeoutError' ||
                                error?.message?.includes('Timeout');

          if (isNetworkError && retryCount < maxRetries) {
            console.log(`⚠️ Network/timeout error on event ${i + 1}, retrying (${retryCount}/${maxRetries})...`);
            // Wait longer before retrying network/timeout errors
            await this.page.waitForTimeout(2000);
            continue;
          } else {
            console.log(`⚠️ Error scraping event ${i + 1} after ${retryCount} attempts:`, error);
            // Add error event with basic info only after all retries failed
            allEvents.push({
              eventVenue: this.config.venueName,
              eventArtist: 'Error extracting artist',
              eventDate: 'Error extracting date',
              eventLink: link,
              eventTime: 'Error extracting time',
              eventImgSrc: ''
            });
            break;
          }
        }
      }
    }

    console.log(`🎉 Total events collected: ${allEvents.length}`);

    // Save the data
    await this.saveEvents(allEvents);

    // Expand date ranges and return cleaned data without internal properties
    const expandedEvents = this.expandDateRanges(allEvents);
    return this.cleanEventDataForOutput(expandedEvents);
  }

  /**
   * Scrape individual event page using a fresh browser context to avoid timeout issues
   */
  private async scrapeIndividualEventWithFreshContext(eventLink: string, index: number): Promise<VenueEvent> {
    // Get the browser instance from the current page
    const browser = this.page.context().browser();
    if (!browser) {
      throw new Error('Browser instance not available');
    }

    // Create a fresh context for this event
    const eventContext = await browser.newContext();
    const eventPage = await eventContext.newPage();

    try {
      // Navigate to the event page with increased timeout
      await eventPage.goto(eventLink, {
        timeout: 30000,
        waitUntil: 'domcontentloaded'
      });
      await eventPage.waitForLoadState('domcontentloaded', { timeout: 30000 });

      // Extract event data based on venue-specific selectors
      const eventData = await this.extractCavernsEventData(eventPage, eventLink, index);

      return eventData;
    } finally {
      // Always close the fresh context
      await eventContext.close();
    }
  }

  /**
   * Extract Caverns-specific event data
   */
  private async extractCavernsEventData(page: Page, eventLink: string, index: number): Promise<VenueEvent> {
    try {
      // Wait for page to load
      await page.waitForLoadState('networkidle');

      // Extract artist/title information
      const artist = await this.extractTextWithPage(page, [
        'h1', 'h2', '.event-title', '[class*="title"]', '[class*="artist"]',
        '.event-header h1', '.event-header h2', '.event-name'
      ]);

      // Extract date information and normalize it
      const rawDate = await this.extractTextWithPage(page, [
        '.event-date', '[class*="date"]', '.date', 'time', '[class*="time"]',
        '.event-info .date', '.event-details .date'
      ]);
      const date = DateNormalizer.normalizeDate(rawDate);

      // Extract time information
      const time = await this.extractTextWithPage(page, [
        '.event-time', '[class*="time"]', '.time', '[class*="hour"]', '[class*="start"]',
        '.event-info .time', '.event-details .time', '.eventColl-detail--doors'
      ]);

      // Extract venue information
      const venue = await this.extractTextWithPage(page, [
        '.event-venue', '[class*="location"]', '.location', '[class*="venue"]'
      ]) || 'The Caverns';

      // Event poster inside .eventColl-img; avoid header logos that also use .contentImg
      const imageUrl = await this.extractCavernsEventImageSrc(page);

      return {
        eventVenue: venue.trim(),
        eventArtist: artist.trim(),
        eventDate: date.trim(),
        eventTime: time.trim(),
        eventLink: eventLink,
        eventImgSrc: imageUrl.trim()
      };
    } catch (error) {
      console.log('⚠️ Error extracting Caverns event data:', error);
      return {
        eventVenue: 'caverns',
        eventArtist: 'Error extracting artist',
        eventDate: 'Error extracting date',
        eventLink: eventLink,
        eventTime: 'Error extracting time',
        eventImgSrc: ''
      };
    }
  }

  /**
   * Prefer Spacecrafted event block, then schema.org image; avoids header img.contentImg matches.
   */
  private async extractCavernsEventImageSrc(page: Page): Promise<string> {
    const selectors = [
      '.eventColl-img img[itemprop="image"]',
      '.eventColl-img img.contentImg',
      'img[itemprop="image"]',
    ];

    for (const selector of selectors) {
      try {
        const element = page.locator(selector).first();
        if ((await element.count()) > 0) {
          const src = await element.getAttribute('src');
          if (src?.trim()) {
            return src.trim();
          }
        }
      } catch {
        continue;
      }
    }

    return '';
  }
}
