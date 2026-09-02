// File-based storage helper functions (JSON and CSV)

import fs from 'fs/promises';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';

export async function saveToJSON(scrapedData: any[], venueName: string = 'caverns') {
  try {
    // Create data directory if it doesn't exist
    await fs.mkdir('./data', { recursive: true });

    const filename = `${venueName}_events_${new Date().toISOString().split('T')[0]}.json`;
    const filepath = path.join('./data', filename);

    // Determine the correct source URL based on venue
    const getSourceUrl = (venue: string): string => {
      switch (venue.toLowerCase()) {
        case 'tivoli':
          return 'https://tivolichattanooga.com/upcoming-events';
        case 'signal':
          return 'https://signalmountain.com/events';
        case 'barrelhouse':
          return 'https://barrelhousebrewing.com/events';
        case 'caverns':
          return 'https://www.thecaverns.com/shows';
        default:
          return 'https://www.thecaverns.com/shows'; // fallback
      }
    };

    // Save with metadata
    const dataWithMetadata = {
      scrapedAt: new Date().toISOString(),
      totalItems: scrapedData.length,
      venue: venueName,
      source: getSourceUrl(venueName),
      items: scrapedData
    };

    await fs.writeFile(filepath, JSON.stringify(dataWithMetadata, null, 2));
    console.log(`💾 Saved ${scrapedData.length} items to ${filepath}`);
  } catch (error) {
    console.error('❌ JSON save error:', error);
  }
}

export async function saveToCSV(scrapedData: any[], venueName: string = 'caverns') {
  try {
    // Create data directory if it doesn't exist
    await fs.mkdir('./data', { recursive: true });

    const csvWriter = createObjectCsvWriter({
      path: `./data/${venueName}_events_${new Date().toISOString().split('T')[0]}.csv`,
      header: [
        { id: 'eventVenue', title: 'Event Venue' },
        { id: 'eventArtist', title: 'Event Artist' },
        { id: 'eventDate', title: 'Event Date' },
        { id: 'eventLink', title: 'Event Link' },
        { id: 'eventTime', title: 'Event Time' },
        { id: 'eventImgSrc', title: 'Event Image Source' },
        { id: 'scrapedAt', title: 'Scraped At' }
      ]
    });

    const csvData = scrapedData.map(item => ({
      eventVenue: item.eventVenue || '',
      eventArtist: item.eventArtist || '',
      eventDate: item.eventDate || '',
      eventLink: item.eventLink || '',
      eventTime: item.eventTime || '',
      eventImgSrc: item.eventImgSrc || '',
      scrapedAt: new Date().toISOString()
    }));

    await csvWriter.writeRecords(csvData);
    console.log(`📊 Saved ${scrapedData.length} items to CSV`);
  } catch (error) {
    console.error('❌ CSV save error:', error);
  }
}
