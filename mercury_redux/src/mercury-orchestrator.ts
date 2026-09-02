// Main orchestrator for venue scraping
// Translated from Python main.py

import { chromium } from 'playwright';
import { VenueScraper, VENUE_CONFIGS, VenueEvent } from './venue-scrapers';
import { cableService } from './cable-service';
import { venueEventsToCableIngestItems } from './cable-ingest-mapper';
import { processPosterBatch } from './poster-pipeline';
import { venueGuidForScraperKey } from './cable-constants';

export class MercuryOrchestrator {
  private browser: any;
  private context: any;

  constructor() {
    this.browser = null;
    this.context = null;
  }

  /**
   * Initialize browser and context
   */
  async initialize(): Promise<void> {
    console.log('🚀 Initializing Mercury Orchestrator...');

    this.browser = await chromium.launch({
      headless: true,
      slowMo: 1000, // Slow down for better reliability
    });

    this.context = await this.browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    });

    console.log('✅ Browser initialized');
  }

  /**
   * Scrape a specific venue
   */
  async scrapeVenue(venueKey: keyof typeof VENUE_CONFIGS): Promise<VenueEvent[]> {
    if (!this.context) {
      throw new Error('Orchestrator not initialized. Call initialize() first.');
    }

    const page = await this.context.newPage();
    const config = VENUE_CONFIGS[venueKey];
    const scraper = new VenueScraper(page, config);

    try {
      console.log(`🎵 Starting ${venueKey} venue scraping...`);
      const events = await scraper.scrapeWithRetry();

      // Get statistics
      scraper.getEventStats(events);

      console.log(`✅ Successfully scraped ${events.length} events from ${venueKey}`);
      return events;
    } finally {
      await page.close();
    }
  }

  /**
   * Scrape multiple venues
   */
  async scrapeMultipleVenues(
    venueKeys: (keyof typeof VENUE_CONFIGS)[]
  ): Promise<Record<string, VenueEvent[]>> {
    const results: Record<string, VenueEvent[]> = {};

    for (const venueKey of venueKeys) {
      try {
        results[venueKey] = await this.scrapeVenue(venueKey);

        // Add delay between venues to be respectful
        await new Promise((resolve) => setTimeout(resolve, 5000));
      } catch (error) {
        console.error(`❌ Error scraping ${venueKey}:`, error);
        results[venueKey] = [];
      }
    }

    return results;
  }

  /**
   * Scrape all configured Chattanooga venues and send to Cable (Postgres via API).
   */
  async scrapeAllAndSendToCable(): Promise<void> {
    console.log('🌍 Starting comprehensive venue scraping for Cable...');

    const venueKeys: (keyof typeof VENUE_CONFIGS)[] = [
      'tivoli',
      'signal',
      'caverns',
      'barrelhouse',
      'barkingLegs',
    ];

    for (const venueKey of venueKeys) {
      try {
        console.log(`\n🎵 Scraping ${venueKey}...`);
        let events = await this.scrapeVenue(venueKey);
        events = await processPosterBatch(events, 'chat', venueKey);
        const scrapeRunId = await cableService.startScrapeRun(venueGuidForScraperKey(venueKey)!);
        const batchKey = `mercury-${venueKey}-${new Date().toISOString().slice(0, 10)}`;
        const items = venueEventsToCableIngestItems(venueKey, events);
        if (items.length > 0) {
          await cableService.ingestWithRetry(items, 3, scrapeRunId, batchKey);
        }
        if (scrapeRunId) await cableService.completeScrapeRun(scrapeRunId, events.length, items.length === 0 ? 'empty' : 'success');

        await new Promise((resolve) => setTimeout(resolve, 5000));
      } catch (error) {
        console.error(`❌ Error scraping ${venueKey}:`, error);
      }
    }

    console.log(`\n🎉 Venue scrape cycle complete`);
  }

  /**
   * Test Cable API connectivity (/api/health).
   */
  async testCableConnection(): Promise<boolean> {
    console.log('🔍 Testing Cable API connection...');
    const ok = await cableService.testConnection();

    if (ok) console.log('✅ Cable API connection successful');
    else console.log('❌ Cable API connection failed');

    return ok;
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    if (this.context) {
      await this.context.close();
    }
    if (this.browser) {
      await this.browser.close();
    }
    console.log('🧹 Cleanup completed');
  }
}

// Main execution function (matches Python main.py)
export async function main(): Promise<void> {
  const orchestrator = new MercuryOrchestrator();

  try {
    await orchestrator.initialize();

    const cableOk = await orchestrator.testCableConnection();
    if (!cableOk) {
      console.log('⚠️ Cable API not available, continuing with local scraping only');
    }

    await orchestrator.scrapeAllAndSendToCable();
  } catch (error) {
    console.error('❌ Error in main execution:', error);
  } finally {
    await orchestrator.cleanup();
  }
}

// Individual venue scraping functions (matches Python service functions)
export async function fetchSignalEventData(): Promise<VenueEvent[]> {
  const orchestrator = new MercuryOrchestrator();

  try {
    await orchestrator.initialize();
    return await orchestrator.scrapeVenue('signal');
  } finally {
    await orchestrator.cleanup();
  }
}

export async function fetchTivoliEventData(): Promise<VenueEvent[]> {
  const orchestrator = new MercuryOrchestrator();

  try {
    await orchestrator.initialize();
    return await orchestrator.scrapeVenue('tivoli');
  } finally {
    await orchestrator.cleanup();
  }
}

export async function fetchCavernEventData(): Promise<VenueEvent[]> {
  const orchestrator = new MercuryOrchestrator();

  try {
    await orchestrator.initialize();
    return await orchestrator.scrapeVenue('caverns');
  } finally {
    await orchestrator.cleanup();
  }
}

export async function fetchBarrelhouseEventData(): Promise<VenueEvent[]> {
  const orchestrator = new MercuryOrchestrator();

  try {
    await orchestrator.initialize();
    return await orchestrator.scrapeVenue('barrelhouse');
  } finally {
    await orchestrator.cleanup();
  }
}

export async function fetchBarkingLegsEventData(): Promise<VenueEvent[]> {
  const orchestrator = new MercuryOrchestrator();

  try {
    await orchestrator.initialize();
    return await orchestrator.scrapeVenue('barkingLegs');
  } finally {
    await orchestrator.cleanup();
  }
}

// Run main if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}
