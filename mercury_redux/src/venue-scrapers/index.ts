// Main venue scrapers index file
// Exports all venue scraper classes and maintains backward compatibility

import { Page } from '@playwright/test';
import { VenueEvent, ScrapingConfig } from './types';
import { TivoliScraper } from './tivoli';
import { CavernsScraper } from './caverns';
import { SignalScraper } from './signal';
import { BarrelhouseScraper } from './barrelhouse';
import { BarkingLegsScraper } from './barking-legs';

// Export types
export { VenueEvent, ScrapingConfig } from './types';

// Export individual scrapers
export { TivoliScraper } from './tivoli';
export { CavernsScraper } from './caverns';
export { SignalScraper } from './signal';
export { BarrelhouseScraper } from './barrelhouse';
export { BarkingLegsScraper } from './barking-legs';

// Venue configurations (maintaining backward compatibility)
export const VENUE_CONFIGS = {
  caverns: {
    venueName: 'caverns',
    baseUrl: 'https://www.thecaverns.com/shows',
    eventSelector: '.eventColl-item',
    maxScrollAttempts: 20,
    scrollDelay: 3000,
    scrapingStrategy: 'caverns-hybrid' as const
  },
  signal: {
    venueName: 'signal',
    baseUrl: 'https://www.thesignaltn.com',
    eventSelector: 'a[href*="/events/detail/"]',
    maxScrollAttempts: 1,
    scrollDelay: 1000,
    scrapingStrategy: 'link-collection' as const
  },
  tivoli: {
    venueName: 'tivoli',
    baseUrl: 'https://tivolichattanooga.com/upcoming-events',
    eventSelector: '.venue-event__title-link',
    maxScrollAttempts: 1,
    scrollDelay: 1000,
    scrapingStrategy: 'link-collection' as const
  },
  barrelhouse: {
    venueName: 'barrelhouse',
    baseUrl: 'https://www.barrelhouseballroom.com/shows-3',
    eventSelector: 'a[href*="ticket"]', // Links that contain "ticket" in href
    maxScrollAttempts: 1,
    scrollDelay: 1000,
    scrapingStrategy: 'link-collection' as const
  },
  barkingLegs: {
    venueName: 'barkingLegs',
    baseUrl: 'https://www.barkinglegs.org/ourevents',
    eventSelector: '.eventlist-event--upcoming',
    maxScrollAttempts: 20,
    scrollDelay: 3000,
    scrapingStrategy: 'infinite-scroll' as const
  }
};

// Legacy VenueScraper class for backward compatibility
export class VenueScraper {
  private scraper: TivoliScraper | CavernsScraper | SignalScraper | BarrelhouseScraper | BarkingLegsScraper;

  constructor(page: Page, config: ScrapingConfig) {
    // Create the appropriate scraper based on venue name
    switch (config.venueName.toLowerCase()) {
      case 'tivoli':
        this.scraper = new TivoliScraper(page, config);
        break;
      case 'caverns':
        this.scraper = new CavernsScraper(page, config);
        break;
      case 'signal':
        this.scraper = new SignalScraper(page, config);
        break;
      case 'barrelhouse':
        this.scraper = new BarrelhouseScraper(page, config);
        break;
      case 'barkinglegs':
        this.scraper = new BarkingLegsScraper(page, config);
        break;
      default:
        this.scraper = new CavernsScraper(page, config);
        break;
    }
  }

  async scrape(): Promise<VenueEvent[]> {
    return await this.scraper.scrape();
  }

  async scrapeWithRetry(): Promise<VenueEvent[]> {
    return await this.scraper.scrapeWithRetry();
  }

  getEventStats(events: VenueEvent[]): any {
    return this.scraper.getEventStats(events);
  }
}

// Utility functions for backward compatibility
export async function scrapeVenue(page: Page, venueKey: keyof typeof VENUE_CONFIGS): Promise<VenueEvent[]> {
  const config = VENUE_CONFIGS[venueKey];
  const scraper = new VenueScraper(page, config);
  return await scraper.scrapeWithRetry();
}

export async function scrapeMultipleVenues(page: Page, venueKeys: (keyof typeof VENUE_CONFIGS)[]): Promise<Record<string, VenueEvent[]>> {
  const results: Record<string, VenueEvent[]> = {};
  
  for (const venueKey of venueKeys) {
    try {
      console.log(`🎵 Scraping ${venueKey}...`);
      results[venueKey] = await scrapeVenue(page, venueKey);
      
      // Add delay between venues to be respectful
      await page.waitForTimeout(5000);
    } catch (error) {
      console.error(`❌ Error scraping ${venueKey}:`, error);
      results[venueKey] = [];
    }
  }
  
  return results;
}
