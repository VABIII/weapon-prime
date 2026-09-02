// Barrelhouse Ballroom venue scraper

import { Page } from '@playwright/test';
import { BaseVenueScraper } from './base';
import { VenueEvent, ScrapingConfig } from './types';
import { DateNormalizer } from './date-normalizer';

export class BarrelhouseScraper extends BaseVenueScraper {
  constructor(page: Page, config: ScrapingConfig) {
    super(page, config);
  }

  /**
   * Main scraping method for Barrelhouse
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
      const eventData = await this.extractBarrelhouseEventData(eventPage, eventLink, index);
      
      return eventData;
    } finally {
      // Always close the fresh context
      await eventContext.close();
    }
  }

  /**
   * Extract Barrelhouse-specific event data using a specific page instance
   */
  private async extractBarrelhouseEventData(page: Page, eventLink: string, index: number): Promise<VenueEvent> {
    try {
      // Extract artist/title from page title or main heading
      const title = await page.title();
      const artist = await this.extractTextWithPage(page, ['h1', 'h2', '.event-title', '.artist-name']);
      
      // Extract date and time information
      const rawDateTime = await this.extractTextWithPage(page, ['.event-date', '.date', '[class*="date"]', '.event-time', '.time', '[class*="time"]', '[class*="doors"]']);
      
      // Parse the combined date/time string if it contains the problematic format
      let date = '';
      let time = '';
      
      if (rawDateTime.includes('Event date & time')) {
        // Extract date and time from the problematic format
        const dateTimeMatch = rawDateTime.match(/Event date & time\s+(\w+)\s+(\d+),\s*(\d{4})(\d{2}):(\d{2})\s*(AM|PM)/i);
        if (dateTimeMatch) {
          const [, month, day, year, hour, minute, ampm] = dateTimeMatch;
          const dateString = `${month} ${day}, ${year}`;
          date = DateNormalizer.normalizeDate(dateString);
          time = `${hour}:${minute} ${ampm}`;
        } else {
          // Fallback: try to extract just the date part
          const dateMatch = rawDateTime.match(/Event date & time\s+(\w+\s+\d+,\s*\d{4})/i);
          if (dateMatch) {
            date = DateNormalizer.normalizeDate(dateMatch[1]);
            time = rawDateTime; // Keep original as fallback
          } else {
            date = DateNormalizer.normalizeDate(rawDateTime);
            time = rawDateTime;
          }
        }
      } else {
        // Handle normal separate date and time extraction
        const rawDate = await this.extractTextWithPage(page, ['.event-date', '.date', '[class*="date"]']);
        const rawTime = await this.extractTextWithPage(page, ['.event-time', '.time', '[class*="time"]', '[class*="doors"]']);
        
        date = DateNormalizer.normalizeDate(rawDate);
        time = rawTime.trim();
      }
      
      // Extract image from event page using accurate HTML structure
      let imageSrc = '';
      try {
        // Target images based on the actual HTML structure from the website
        // Prioritize Promotix-hosted event images first, then specific selectors
        const imageSelectors = [
          'xpath=/html/body/div[2]/main/article/section[3]/div[2]/div/div/div/div[2]/div/div[1]/div/div/div/div[1]/div[1]/a/div/img', // Exact XPath to the event image
          'img[src*="promotix.s3.us-east-1.amazonaws.com"]', // Direct Promotix S3 images
          'img[src*="promotix"]', // Promotix hosted images (but filter out tracking pixels)
          '.summary-thumbnail.img-wrapper img', // Combined classes as they appear in HTML
          '.summary-thumbnail-image', // Direct class on the img element
          '.summary-thumbnail img', // Images inside summary-thumbnail containers
          '.img-wrapper img', // Images inside img-wrapper containers
          'img[data-src*="squarespace-cdn.com"]', // Squarespace CDN images (data-src attribute)
          'img[src*="squarespace-cdn.com"]', // Squarespace CDN images (src attribute)
          'img[data-image*="squarespace-cdn.com"]', // Squarespace CDN images (data-image attribute)
          'img[src*="event"]', // Event-related images
          'img[src*="artist"]', // Artist-related images
          'img[src*="show"]', // Show-related images
          'img[src*="ticket"]', // Ticket-related images
          'article img', // Images in article elements
          'figure img', // Images in figure elements
          '.event-image img', // Event image containers
          '.hero img', // Hero section images
          'img' // Fallback to any image
        ];
        
        for (const selector of imageSelectors) {
          try {
            const img = page.locator(selector).first();
            if (await img.count() > 0) {
              // Try src attribute first, then data-src, then data-image
              let src = await img.getAttribute('src') || '';
              if (!src) {
                src = await img.getAttribute('data-src') || '';
              }
              if (!src) {
                src = await img.getAttribute('data-image') || '';
              }
              
              // Filter out tracking pixels and advertising images
              if (src && 
                  !src.includes('adroll.com') && 
                  !src.includes('google-analytics') &&
                  !src.includes('facebook.com') &&
                  !src.includes('doubleclick') &&
                  !src.includes('googlesyndication') &&
                  !src.includes('bat.bing.com') && // Bing tracking
                  !src.includes('1x1') &&
                  !src.includes('pixel') &&
                  !src.includes('grey-calendar-icon') && // Filter out generic calendar icons
                  !src.includes('tracking') &&
                  src.length > 20) { // Basic length check to avoid tiny tracking images
                imageSrc = src;
                break;
              }
            }
          } catch (e) {
            continue;
          }
        }
      } catch (error) {
        console.log('⚠️ Error extracting Barrelhouse image:', error);
      }
      
      return {
        eventVenue: 'Barrelhouse Ballroom',
        eventArtist: artist.trim() || title.trim(),
        eventDate: date.trim(),
        eventLink: eventLink,
        eventTime: time.trim(),
        eventImgSrc: imageSrc.trim()
      };
    } catch (error) {
      console.log(`⚠️ Error extracting Barrelhouse event data:`, error);
      throw error;
    }
  }
}
