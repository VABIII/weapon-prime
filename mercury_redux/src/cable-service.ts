/**
 * Cable API ingest client (PostgreSQL-backed source of truth).
 * @see cable/docs/04-api-contract.md
 */

import type { VenueEvent } from './venue-scrapers';
import {
  type CableIngestItem,
  venueEventsToCableIngestItems,
} from './cable-ingest-mapper';
import { getMercuryAccessToken } from './cable-auth';

export type CableIngestResponse = {
  ingestBatchId?: string;
  created: number;
  updated: number;
  skipped: number;
  errors: { index: number; message: string }[];
};

function baseUrl(): string {
  return (process.env.CABLE_BASE_URL || 'http://localhost:5265').replace(/\/$/, '');
}

function ingestUrl(): string {
  return process.env.CABLE_INGEST_URL || `${baseUrl()}/api/ingest/events`;
}

async function ingestHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'user-agent': 'mercury-playwright/1.0.0',
  };
  const token = await getMercuryAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    const key = process.env.CABLE_INGEST_API_KEY;
    if (key) headers['X-Cable-Ingest-Key'] = key;
  }
  return headers;
}

export class CableIngestService {
  async startScrapeRun(venueGuid: string): Promise<string | undefined> {
    try {
      const res = await fetch(`${baseUrl()}/api/ops/scrape-runs`, {
        method: 'POST',
        headers: await ingestHeaders(),
        body: JSON.stringify({ venueGuid }),
      });
      if (!res.ok) return undefined;
      const body = (await res.json()) as { scrapeRunId: string };
      return body.scrapeRunId;
    } catch {
      return undefined;
    }
  }

  async completeScrapeRun(scrapeRunId: string, eventsFound: number, status: string): Promise<void> {
    try {
      await fetch(`${baseUrl()}/api/ops/scrape-runs/${scrapeRunId}/complete`, {
        method: 'PATCH',
        headers: await ingestHeaders(),
        body: JSON.stringify({ eventsFound, status }),
      });
    } catch {
      /* non-fatal */
    }
  }

  async ingestBatch(
    items: CableIngestItem[],
    scrapeRunId?: string,
    idempotencyKey?: string
  ): Promise<CableIngestResponse> {
    if (items.length === 0) {
      return { created: 0, updated: 0, skipped: 0, errors: [] };
    }

    const url = ingestUrl();
    console.log(`📤 Sending ${items.length} events to Cable ingest...`);
    console.log(`🎯 ${url}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: await ingestHeaders(),
      body: JSON.stringify({
        events: items,
        scrapeRunId,
        idempotencyKey,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Cable ingest HTTP ${response.status}: ${text}`);
    }

    const result = (await response.json()) as CableIngestResponse;
    console.log(
      `✅ Cable ingest: created=${result.created} updated=${result.updated} errors=${result.errors?.length ?? 0}`
    );
    if (result.errors?.length) console.log('📊 Ingest errors:', result.errors);
    return result;
  }

  async ingestVenueEvents(scraperKey: string, events: VenueEvent[]): Promise<CableIngestResponse> {
    const items = venueEventsToCableIngestItems(scraperKey, events);
    return this.ingestBatch(items);
  }

  async ingestWithRetry(
    items: CableIngestItem[],
    maxRetries: number = 3,
    scrapeRunId?: string,
    idempotencyKey?: string
  ): Promise<CableIngestResponse> {
    let attempt = 0;
    while (attempt < maxRetries) {
      try {
        return await this.ingestBatch(items, scrapeRunId, idempotencyKey);
      } catch (error) {
        attempt++;
        console.log(`🔄 Cable ingest attempt ${attempt} failed:`, error);
        if (attempt >= maxRetries) throw error;
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    throw new Error('Cable ingest failed after retries');
  }

  async testConnection(): Promise<boolean> {
    try {
      const res = await fetch(`${baseUrl()}/api/health`, {
        headers: { 'user-agent': 'mercury-playwright/1.0.0' },
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const cableService = new CableIngestService();
