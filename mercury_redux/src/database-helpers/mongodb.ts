// MongoDB database helper functions
// Temporarily disabled due to module compatibility issues

export async function saveToMongoDB(scrapedData: any[], venueName: string = 'caverns') {
  console.log(`⚠️ MongoDB temporarily disabled due to module compatibility issues`);
  console.log(`📊 Would have saved ${scrapedData.length} items to MongoDB for venue: ${venueName}`);
  // TODO: Fix MongoDB module compatibility and re-enable
}
