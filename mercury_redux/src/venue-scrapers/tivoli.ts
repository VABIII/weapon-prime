// Tivoli Theatre venue scraper

import { Page } from '@playwright/test';
import { BaseVenueScraper } from './base';
import { VenueEvent, ScrapingConfig } from './types';
import { DateNormalizer } from './date-normalizer';

export class TivoliScraper extends BaseVenueScraper {
  constructor(page: Page, config: ScrapingConfig) {
    super(page, config);
  }

  /**
   * Main scraping method for Tivoli
   */
  async scrape(): Promise<VenueEvent[]> {
    return await this.scrapeWithLinkCollection();
  }

  /**
   * Scrape events by collecting links first, then visiting each event page with fresh browser contexts
   */
  private async scrapeWithLinkCollection(): Promise<VenueEvent[]> {
    console.log(`🔗 Starting ${this.config.venueName} venue scraping with link collection...`);
    
    await this.page.goto(this.config.baseUrl);
    
    // Wait for initial content to load
    await this.page.waitForSelector(this.config.eventSelector, { timeout: 10000 });
    
    // Step 1: Collect all event links
    const eventLinks = await this.collectEventLinks();
    console.log(`📋 Found ${eventLinks.length} event links`);
    
    // Step 2: Process each event with fresh browser contexts to avoid timeout issues
    const allEvents: VenueEvent[] = [];
    
    for (let i = 0; i < eventLinks.length; i++) {
      const link = eventLinks[i];
      console.log(`🎯 Scraping event ${i + 1}/${eventLinks.length}: ${link}`);
      
      try {
        const event = await this.scrapeIndividualEventWithFreshContext(link, i + 1);
        allEvents.push(event);
        
        // Add delay between requests to be respectful
        await this.page.waitForTimeout(500);
      } catch (error) {
        console.log(`⚠️ Error scraping event ${i + 1}:`, error);
        // Add error event with basic info
        allEvents.push({
          eventVenue: this.config.venueName,
          eventArtist: 'Error extracting artist',
          eventDate: 'Error extracting date',
          eventLink: link,
          eventTime: 'Error extracting time',
          eventImgSrc: ''
        });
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
   * Collect event links from the main venue page
   */
  private async collectEventLinks(): Promise<string[]> {
    const links = await this.page.locator(this.config.eventSelector).all();
    const eventLinks: string[] = [];
    
    for (const link of links) {
      try {
        const href = await link.getAttribute('href');
        if (href) {
          // Make sure the link is absolute
          let fullLink = href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
          
          // Fix Tivoli URLs by removing '/upcoming-events' from the path
          if (this.config.venueName === 'tivoli' && fullLink.includes('/upcoming-events/venue-event/')) {
            fullLink = fullLink.replace('/upcoming-events/venue-event/', '/venue-event/');
          }
          
          eventLinks.push(fullLink);
        }
      } catch (error) {
        console.log('⚠️ Error getting link attribute:', error);
      }
    }
    
    return eventLinks;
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
      // Navigate to the event page
      await eventPage.goto(eventLink, { timeout: 15000 });
      await eventPage.waitForLoadState('domcontentloaded', { timeout: 15000 });
      
      // Extract event data based on venue-specific selectors
      const eventData = await this.extractTivoliEventData(eventPage, eventLink, index);
      
      return eventData;
    } finally {
      // Always close the fresh context
      await eventContext.close();
    }
  }

  /**
   * Extract Tivoli-specific event data using a specific page instance
   */
  private async extractTivoliEventData(page: Page, eventLink: string, index: number): Promise<VenueEvent> {
    try {
      // Extract data using the specific CSS selectors provided
      const artist = await this.extractTextWithPage(page, ['.ve-page__title']);
      const rawDate = await this.extractTextWithPage(page, ['div.ve-page__dates > div.ve-page__detail-value']);
      const date = DateNormalizer.normalizeDate(rawDate);
      const time = await this.extractTextWithPage(page, ['div.ve-page__time > div.ve-page__detail-value']);
      const venue = await this.extractTextWithPage(page, ['div.ve-page__venue > div.ve-page__detail-value > span']);
      
      // Extract image source from CSS style attribute
      let imageSrc = '';
      try {
        // Find the element using the XPath equivalent CSS selector
        const styleElement = page.locator('body > div:first-child > div > div > div > main > div > div > div > div:first-child > div:first-child').first();
        
        if (await styleElement.count() > 0) {
          const styleAttribute = await styleElement.getAttribute('style');
          
          if (styleAttribute) {
            // Extract URL from style attribute between parentheses
            const openParenIndex = styleAttribute.indexOf('(');
            const closeParenIndex = styleAttribute.indexOf(')');
            
            if (openParenIndex !== -1 && closeParenIndex !== -1 && openParenIndex < closeParenIndex) {
              imageSrc = styleAttribute.substring(openParenIndex + 1, closeParenIndex).replace(/['"]/g, '');
            }
          }
        }
        
        // Fallback to regular img selector if the style extraction fails
        if (!imageSrc) {
          const imageElement = page.locator('img').first();
          if (await imageElement.count() > 0) {
            imageSrc = await imageElement.getAttribute('src') || '';
          }
        }
      } catch (error) {
        console.log('⚠️ Error extracting Tivoli image:', error);
      }
      
      return {
        eventVenue: venue.trim() || 'Tivoli Theatre',
        eventArtist: artist.trim(),
        eventDate: date.trim(),
        eventLink: eventLink,
        eventTime: time.trim(),
        eventImgSrc: imageSrc.trim()
      };
    } catch (error) {
      console.log(`⚠️ Error extracting Tivoli event data:`, error);
      throw error;
    }
  }
}
