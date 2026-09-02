// PostgreSQL database helper functions
// Temporarily disabled due to potential module compatibility issues

export async function saveToPostgreSQL(scrapedData: any[], venueName: string = 'caverns') {
  console.log(`⚠️ PostgreSQL temporarily disabled due to potential module compatibility issues`);
  console.log(`📊 Would have saved ${scrapedData.length} items to PostgreSQL for venue: ${venueName}`);
  // TODO: Fix PostgreSQL module compatibility and re-enable
}
