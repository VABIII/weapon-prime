// Main database helpers index file
// Exports all database functions and utilities

// Database functions - core functions always available
export { saveToSQLite, queryEventsFromSQLite } from './sqlite';
export { saveToJSON, saveToCSV } from './files';

// Optional database functions - use dynamic imports when needed
// export { saveToPostgreSQL } from './postgresql';
// export { saveToSQLServer } from './sqlserver';
// export { saveToMongoDB } from './mongodb';

// Utility functions
export { validateEventData, cleanEventData } from './utils';

// Import core functions that are always available
import { saveToSQLite } from './sqlite';
import { saveToJSON, saveToCSV } from './files';

// Unified save function with dynamic imports for optional databases
export async function saveScrapedData(scrapedData: any[], venueName: string = 'caverns', methods: string[] = ['json', 'csv']) {
  console.log(`💾 Saving ${scrapedData.length} items for venue: ${venueName}`);
  
  for (const method of methods) {
    try {
      switch (method.toLowerCase()) {
        case 'sqlite':
          await saveToSQLite(scrapedData, venueName);
          break;
        case 'postgresql':
          const { saveToPostgreSQL } = await import('./postgresql');
          await saveToPostgreSQL(scrapedData, venueName);
          break;
        case 'sqlserver':
          const { saveToSQLServer } = await import('./sqlserver');
          await saveToSQLServer(scrapedData, venueName);
          break;
        case 'mongodb':
          const { saveToMongoDB } = await import('./mongodb');
          await saveToMongoDB(scrapedData, venueName);
          break;
        case 'csv':
          await saveToCSV(scrapedData, venueName);
          break;
        case 'json':
        default:
          await saveToJSON(scrapedData, venueName);
          break;
      }
    } catch (error) {
      console.error(`❌ Error saving with ${method}:`, error);
    }
  }
}
