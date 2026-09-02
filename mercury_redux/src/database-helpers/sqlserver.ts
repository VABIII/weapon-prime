// SQL Server database helper functions
// Temporarily disabled due to potential module compatibility issues

export async function saveToSQLServer(scrapedData: any[], venueName: string = 'caverns') {
  console.log(`⚠️ SQL Server temporarily disabled due to potential module compatibility issues`);
  console.log(`📊 Would have saved ${scrapedData.length} items to SQL Server for venue: ${venueName}`);
  // TODO: Fix SQL Server module compatibility and re-enable
}
