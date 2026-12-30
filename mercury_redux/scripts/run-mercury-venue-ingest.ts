/**
 * Scrape + poster pipeline + Cable ingest for one venue (weapon-x Docker wrapper).
 * Usage: node --env-file=.env --import tsx scripts/run-mercury-venue-ingest.ts signal
 */
import { MercuryOrchestrator } from '../src/mercury-orchestrator';
import { VENUE_CONFIGS } from '../src/venue-scrapers';
import { processPosterBatch } from '../src/poster-pipeline';
import { venueEventsToCableIngestItems } from '../src/cable-ingest-mapper';
import { venueGuidForScraperKey } from '../src/cable-constants';
import { cableService } from '../src/cable-service';

const venueKey = process.argv[2] as keyof typeof VENUE_CONFIGS;
if (!venueKey || !(venueKey in VENUE_CONFIGS)) {
  console.error('Usage: run-mercury-venue-ingest.ts <venueKey>');
  console.error('Keys:', Object.keys(VENUE_CONFIGS).join(', '));
  process.exit(1);
}

async function run(): Promise<void> {
  const orchestrator = new MercuryOrchestrator();
  try {
    await orchestrator.initialize();
    if (!(await orchestrator.testCableConnection())) {
      process.exit(1);
    }
    console.log(`\n🎵 Scraping ${venueKey}...`);
    let events = await orchestrator.scrapeVenue(venueKey);
    events = await processPosterBatch(events, 'chat', venueKey);
    const scrapeRunId = await cableService.startScrapeRun(venueGuidForScraperKey(venueKey)!);
    const batchKey = `mercury-${venueKey}-${new Date().toISOString().slice(0, 10)}`;
    const items = venueEventsToCableIngestItems(venueKey, events);
    if (items.length > 0) {
      await cableService.ingestWithRetry(items, 3, scrapeRunId, batchKey);
    }
    if (scrapeRunId) {
      await cableService.completeScrapeRun(
        scrapeRunId,
        events.length,
        items.length === 0 ? 'empty' : 'success'
      );
    }
    console.log(`\n✅ ${venueKey} ingest complete (${events.length} events)`);
  } finally {
    await orchestrator.cleanup();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});