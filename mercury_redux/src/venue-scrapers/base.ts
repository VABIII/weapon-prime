// Base venue scraper class with common functionality

import { Page } from '@playwright/test';
import { VenueEvent, ScrapingConfig, VenueScraperBase } from './types';
import { DateNormalizer } from './date-normalizer';

export abstract class BaseVenueScraper implements VenueScraperBase {
  protected page: Page;
  protected config: ScrapingConfig;

  constructor(page: Page, config: ScrapingConfig) {
    this.page = page;
    this.config = {
      maxScrollAttempts: 20,
      scrollDelay: 3000,
      saveMethods: ['json', 'csv'],
      retryAttempts: 3,
      ...config
    };
  }

  abstract scrape(): Promise<VenueEvent[]>;

  /**
   * Scrape with retry logic
   */
  async scrapeWithRetry(): Promise<VenueEvent[]> {
    let retryCount = 0;
    const maxRetries = this.config.retryAttempts!;
    
    while (retryCount < maxRetries) {
      try {
        console.log(`🔄 Attempt ${retryCount + 1} of ${maxRetries}`);
        return await this.scrape();
      } catch (error) {
        retryCount++;
        console.log(`❌ Attempt ${retryCount} failed:`, error);
        
        if (retryCount < maxRetries) {
          console.log(`🔄 Retrying in 2 seconds...`);
          await this.page.waitForTimeout(2000);
        } else {
          console.log(`💥 Max retries reached.`);
          throw error;
        }
      }
    }
    
    return [];
  }

  /**
   * Extract text from page using multiple selectors (for fresh context approach)
   */
  protected async extractTextWithPage(page: Page, selectors: string[]): Promise<string> {
    for (const selector of selectors) {
      try {
        const element = page.locator(selector).first();
        if (await element.count() > 0) {
          const text = await element.textContent();
          if (text && text.trim()) {
            return text.trim();
          }
        }
      } catch (error) {
        // Continue to next selector
        continue;
      }
    }
    return '';
  }

  /**
   * Expand multi-day date ranges and normalize each event to "Month Day, Year".
   */
  protected finalizeEvents(events: VenueEvent[]): VenueEvent[] {
    const inputCount = events.length;
    const finalized: VenueEvent[] = [];

    for (const event of events) {
      const dates = DateNormalizer.expandEventDates(event.eventDate);
      for (const eventDate of dates) {
        finalized.push({ ...event, eventDate });
      }
    }

    if (finalized.length !== inputCount) {
      console.log(`📅 Expanded ${inputCount} events to ${finalized.length} individual events`);
    }

    return finalized;
  }

  /**
   * Add year to a date string if it doesn't already have one
   */
  protected addYearToDate(dateString: string): string {
    if (dateString.includes(',')) {
      return dateString;
    }
    return DateNormalizer.normalizeDate(dateString);
  }

  /**
   * Save events using configured methods
   */
  protected async saveEvents(events: VenueEvent[]): Promise<void> {
    if (events.length === 0) {
      console.log('❌ No events to save');
      return;
    }

    // Log first few events to verify
    console.log('🎪 First 3 events:');
    events.slice(0, 3).forEach((event, index) => {
      console.log(`  ${index + 1}: ${event.eventArtist} - ${event.eventDate}`);
    });

    const finalizedEvents = this.finalizeEvents(events);

    // Dynamically import and save using configured methods
    const { saveScrapedData } = await import('../database-helpers/index.js');
    await saveScrapedData(finalizedEvents, this.config.venueName, this.config.saveMethods);
  }

  /**
   * Get basic statistics about scraped events
   */
  getEventStats(events: VenueEvent[]): any {
    const stats = {
      totalEvents: events.length,
      eventsWithArtists: events.filter(e => e.eventArtist && e.eventArtist !== 'Error extracting artist').length,
      eventsWithDates: events.filter(e => e.eventDate && e.eventDate !== 'Error extracting date').length,
      eventsWithTimes: events.filter(e => e.eventTime && e.eventTime !== 'Error extracting time').length,
      eventsWithVenues: events.filter(e => e.eventVenue && e.eventVenue !== '').length,
      eventsWithLinks: events.filter(e => e.eventLink && e.eventLink !== '').length,
      eventsWithImages: events.filter(e => e.eventImgSrc && e.eventImgSrc !== '').length
    };

    console.log('📊 Event Statistics:');
    console.log(`  Total Events: ${stats.totalEvents}`);
    console.log(`  With Artists: ${stats.eventsWithArtists} (${Math.round(stats.eventsWithArtists/stats.totalEvents*100)}%)`);
    console.log(`  With Dates: ${stats.eventsWithDates} (${Math.round(stats.eventsWithDates/stats.totalEvents*100)}%)`);
    console.log(`  With Times: ${stats.eventsWithTimes} (${Math.round(stats.eventsWithTimes/stats.totalEvents*100)}%)`);
    console.log(`  With Venues: ${stats.eventsWithVenues} (${Math.round(stats.eventsWithVenues/stats.totalEvents*100)}%)`);
    console.log(`  With Links: ${stats.eventsWithLinks} (${Math.round(stats.eventsWithLinks/stats.totalEvents*100)}%)`);
    console.log(`  With Images: ${stats.eventsWithImages} (${Math.round(stats.eventsWithImages/stats.totalEvents*100)}%)`);

    return stats;
  }
}
