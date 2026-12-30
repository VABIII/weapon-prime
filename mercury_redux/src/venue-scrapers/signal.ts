// The Signal venue scraper

import { Page } from '@playwright/test';
import { BaseVenueScraper } from './base';
import { VenueEvent, ScrapingConfig } from './types';
import { DateNormalizer } from './date-normalizer';

export class SignalScraper extends BaseVenueScraper {
  constructor(page: Page, config: ScrapingConfig) {
    super(page, config);
  }

  /**
   * Main scraping method for Signal
   */
  async scrape(): Promise<VenueEvent[]> {
    return await this.scrapeWithLinkCollection();
  }

  /**
   * Scrape events by collecting links first, then visiting each event page with fresh browser contexts
   */
  private async scrapeWithLinkCollection(): Promise<VenueEvent[]> {
    console.log(`🔗 Starting ${this.config.venueName} venue scraping with link collection...`);
    
    // Navigate to the correct page based on venue
    const targetUrl =
      this.config.venueName === 'signal'
        ? `${this.config.baseUrl}/events`
        : this.config.baseUrl;

    await this.page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 60000 });

    // Marathon event list uses /events/detail/ links (legacy `.eventlist-button` is gone).
    await this.page.waitForSelector(this.config.eventSelector, { timeout: 30000 });
    
    // Step 1: Collect all event links
    const eventLinks = await this.collectEventLinks();
    console.log(`📋 Found ${eventLinks.length} event links`);
    
    // Step 2: Process each event with fresh browser contexts to avoid timeout issues
    const allEvents: VenueEvent[] = [];
    
    for (let i = 0; i < eventLinks.length; i++) {
      const link = eventLinks[i];
      console.log(`🎯 Scraping event ${i + 1}/${eventLinks.length}: ${link}`);
      
      // Retry logic for network errors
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
                                error?.name === 'TimeoutError';
          
          if (isNetworkError && retryCount < maxRetries) {
            console.log(`⚠️ Network error on event ${i + 1}, retrying (${retryCount}/${maxRetries})...`);
            // Wait longer before retrying network errors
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
   * Collect event links from the main venue page
   */
  private async collectEventLinks(): Promise<string[]> {
    const links = await this.page.locator(this.config.eventSelector).all();
    const eventLinks: string[] = [];
    
    const seen = new Set<string>();
    for (const link of links) {
      try {
        const href = await link.getAttribute('href');
        if (!href || href.includes('axs.com')) continue;
        const fullLink = href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
        if (seen.has(fullLink)) continue;
        seen.add(fullLink);
        eventLinks.push(fullLink);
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
      // Navigate to the event page with increased timeout and retry options
      await eventPage.goto(eventLink, { 
        timeout: 30000,
        waitUntil: 'domcontentloaded'
      });
      await eventPage.waitForLoadState('domcontentloaded', { timeout: 30000 });
      
      // Extract event data based on venue-specific selectors
      const eventData = await this.extractSignalEventData(eventPage, eventLink, index);
      
      return eventData;
    } finally {
      // Always close the fresh context
      await eventContext.close();
    }
  }

  /**
   * Extract Signal-specific event data using a specific page instance
   */
  /** Marathon / AXS event detail pages (2025+) label fields in plain text, not `.event-date`. */
  private async extractMarathonDateTime(page: Page): Promise<{ date: string; time: string }> {
    return page.evaluate(() => {
      const body = document.body?.innerText ?? '';
      const dateFromLabel = body.match(/Date\s*\n\s*([^\n]+)/i)?.[1]?.trim() ?? '';
      const timeFromLabel = body.match(/Event Starts\s*\n\s*([^\n]+)/i)?.[1]?.trim() ?? '';
      const showing = body.match(
        /([A-Za-z]+day,\s+[A-Za-z]+\s+\d{1,2},\s+\d{4}\s+\d{1,2}:\d{2}\s*[AP]M)/i
      )?.[1];
      let date = dateFromLabel;
      let time = timeFromLabel;
      if (showing) {
        const parts = showing.match(
          /^[A-Za-z]+day,\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})\s+(\d{1,2}:\d{2}\s*[AP]M)$/i
        );
        if (parts) {
          if (!date) date = parts[1];
          if (!time) time = parts[2];
        }
      }
      return { date, time };
    });
  }

  private async extractSignalEventData(page: Page, eventLink: string, index: number): Promise<VenueEvent> {
    try {
      const title = (await page.title()).replace(/\s*\|\s*The Signal\s*$/i, '').trim();
      let rawDate = await this.extractTextWithPage(page, ['.event-date']);
      let time = await this.extractTextWithPage(page, ['.event-time-localized-start']);
      if (!rawDate.trim()) {
        const marathon = await this.extractMarathonDateTime(page);
        rawDate = marathon.date;
        if (!time.trim()) time = marathon.time;
      }
      const date = DateNormalizer.normalizeDate(rawDate);
      
      // Try multiple image selectors since the XPath was invalid
      let imageSrc = '';
      try {
        // Try CSS selectors first
        const imageSelectors = [
          'img[src*="event"]',
          'img[src*="artist"]', 
          'img[src*="show"]',
          'article img',
          'figure img',
          'img'
        ];
        
        for (const selector of imageSelectors) {
          try {
            const img = page.locator(selector).first();
            if (await img.count() > 0) {
              imageSrc = await img.getAttribute('src') || '';
              if (imageSrc) break;
            }
          } catch (e) {
            continue;
          }
        }
      } catch (error) {
        console.log('⚠️ Error extracting Signal image:', error);
      }
      
      return {
        eventVenue: 'The Signal',
        eventArtist: title.trim(),
        eventDate: date.trim(),
        eventLink: eventLink,
        eventTime: time.trim(),
        eventImgSrc: imageSrc.trim()
      };
    } catch (error) {
      console.log(`⚠️ Error extracting Signal event data:`, error);
      throw error;
    }
  }
}
