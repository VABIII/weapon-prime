// SQLite database helper functions

import fs from 'fs/promises';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

export async function saveToSQLite(scrapedData: any[], venueName: string = 'caverns') {
  try {
    // Create data directory if it doesn't exist
    await fs.mkdir('./data', { recursive: true });

    const db = await open({
      filename: './data/scraped_venues.db',
      driver: sqlite3.Database
    });

    // Create table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        venue_name TEXT,
        index_number INTEGER,
        event_venue TEXT,
        event_artist TEXT,
        event_date TEXT,
        event_time TEXT,
        event_link TEXT,
        event_img_src TEXT,
        description TEXT,
        raw_text TEXT,
        scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert data
    for (const item of scrapedData) {
      await db.run(
        'INSERT INTO events (venue_name, index_number, event_venue, event_artist, event_date, event_time, event_link, event_img_src, description, raw_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          venueName,
          item.index || 0,
          item.eventVenue || '',
          item.eventArtist || '',
          item.eventDate || '',
          item.eventTime || '',
          item.eventLink || '',
          item.eventImgSrc || '',
          item.description || '',
          item.rawText || ''
        ]
      );
    }

    console.log(`✅ Saved ${scrapedData.length} items to SQLite database`);
    await db.close();
  } catch (error) {
    console.error('❌ SQLite error:', error);
  }
}

export async function queryEventsFromSQLite(venueName?: string, limit?: number) {
  try {
    const db = await open({
      filename: './data/scraped_venues.db',
      driver: sqlite3.Database
    });

    let query = 'SELECT * FROM events';
    const params: any[] = [];

    if (venueName) {
      query += ' WHERE venue_name = ?';
      params.push(venueName);
    }

    query += ' ORDER BY scraped_at DESC';

    if (limit) {
      query += ' LIMIT ?';
      params.push(limit);
    }

    const events = await db.all(query, params);
    await db.close();

    return events;
  } catch (error) {
    console.error('❌ Query error:', error);
    return [];
  }
}
