// Base types and interfaces for venue scraping

import { Page, Locator } from '@playwright/test';

export interface VenueEvent {
  eventVenue: string;
  eventArtist: string;
  eventDate: string;
  eventLink: string;
  eventTime: string;
  eventImgSrc: string;
  /** Optional metadata from standalone scraper scripts */
  index?: number;
  scrapedAt?: string;
}

export interface ScrapingConfig {
  venueName: string;
  baseUrl: string;
  eventSelector: string;
  maxScrollAttempts?: number;
  scrollDelay?: number;
  saveMethods?: string[];
  retryAttempts?: number;
  scrapingStrategy?: 'infinite-scroll' | 'link-collection' | 'caverns-hybrid';
}

export interface VenueScraperBase {
  scrape(): Promise<VenueEvent[]>;
  scrapeWithRetry(): Promise<VenueEvent[]>;
  getEventStats(events: VenueEvent[]): any;
}
