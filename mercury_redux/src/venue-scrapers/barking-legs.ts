// Barking Legs Theater venue scraper

import { Page } from '@playwright/test';
import { BaseVenueScraper } from './base';
import { VenueEvent, ScrapingConfig } from './types';
import { DateNormalizer } from './date-normalizer';

export class BarkingLegsScraper extends BaseVenueScraper {
  constructor(page: Page, config: ScrapingConfig) {
    super(page, config);
  }

  /**
   * Main scraping method for Barking Legs
   */
  async scrape(): Promise<VenueEvent[]> {
    return await this.scrapeWithInfiniteScroll();
  }

  /**
   * Scrape events with infinite scroll pagination
   */
  private async scrapeWithInfiniteScroll(): Promise<VenueEvent[]> {
    console.log(`🎵 Starting ${this.config.venueName} venue scraping with infinite scroll...`);
    
    await this.page.goto(this.config.baseUrl);
    
    // Wait for initial content to load
    await this.page.waitForSelector(this.config.eventSelector, { timeout: 10000 });
    
    const allEvents: VenueEvent[] = [];
    let previousItemCount = 0;
    let scrollAttempts = 0;
    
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
    
    // Extract all events after scrolling is complete
    console.log('🎯 Extracting detailed event information...');
    const finalItems = await this.page.locator(this.config.eventSelector).all();
    
    for (let i = 0; i < finalItems.length; i++) {
      const event = await this.extractBarkingLegsEventData(finalItems[i], i + 1);
      allEvents.push(event);
    }
    
    console.log(`🎉 Total events collected: ${allEvents.length}`);
    
    // Save the data
    await this.saveEvents(allEvents);
    
    // Expand date ranges and return cleaned data without internal properties
    const expandedEvents = this.expandDateRanges(allEvents);
    return this.cleanEventDataForOutput(expandedEvents);
  }

  /**
   * Extract Barking Legs-specific event data
   */
  private async extractBarkingLegsEventData(element: any, index: number): Promise<VenueEvent> {
    try {
      // Extract artist/title information
      const artist = await this.extractText(element, ['.eventlist-title a']);
      
      // Extract date information and normalize it
      const rawDate = await this.extractText(element, ['.event-date']);
      const date = DateNormalizer.normalizeDate(rawDate);
      
      // Extract time information
      const time = await this.extractText(element, ['.event-time-localized-start']);
      
      // Extract venue information
      const venue = 'The Barking Legs Theater';
      
      // Extract link
      const linkElement = element.locator('.eventlist-title a').first();
      const link = await linkElement.getAttribute('href') || '';
      const fullLink = link.startsWith('http') ? link : `${this.config.baseUrl}${link}`;
      
      // Extract image URL from thumbnail
      const thumbnailElement = element.locator('.eventlist-column-thumbnail img').first();
      const imageUrl = await thumbnailElement.getAttribute('src') || '';
      
      return {
        eventVenue: venue,
        eventArtist: artist.trim(),
        eventDate: date.trim(),
        eventLink: fullLink,
        eventTime: time.trim(),
        eventImgSrc: imageUrl.trim()
      };
      
    } catch (error) {
      console.log(`⚠️ Error extracting data from Barking Legs event ${index}:`, error);
      
      // Return minimal data on error
      return {
        eventVenue: 'The Barking Legs Theater',
        eventArtist: 'Error extracting artist',
        eventDate: 'Error extracting date',
        eventLink: '',
        eventTime: 'Error extracting time',
        eventImgSrc: ''
      };
    }
  }

  /**
   * Extract text from element using multiple selectors
   */
  private async extractText(element: any, selectors: string[]): Promise<string> {
    for (const selector of selectors) {
      try {
        const text = await element.locator(selector).first().textContent();
        if (text && text.trim()) {
          return text.trim();
        }
      } catch (error) {
        // Continue to next selector
        continue;
      }
    }
    return '';
  }
}
