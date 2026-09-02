// Debug script to inspect Signal page structure
const { chromium } = require('playwright');

async function debugSignalPage() {
  const browser = await chromium.launch({ headless: false }); // Run with UI to see what's happening
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    console.log('🔍 Debugging Signal page structure...');
    
    // Go to a specific Signal event page
    await page.goto('https://www.thesignaltn.com/tickets/tickets/jason-boland-and-the-stragglers', { timeout: 10000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 });
    
    console.log('📄 Page title:', await page.title());
    
    // Check for various selectors
    const selectors = [
      '.event-date',
      '.event-time-localized-start', 
      'h1',
      'h2',
      'h3',
      '.event-title',
      '.artist-name',
      '[class*="date"]',
      '[class*="time"]',
      '[class*="artist"]',
      'img'
    ];
    
    for (const selector of selectors) {
      try {
        const elements = await page.locator(selector).all();
        console.log(`\n🎯 Selector "${selector}": ${elements.length} elements found`);
        
        for (let i = 0; i < Math.min(elements.length, 3); i++) {
          const text = await elements[i].textContent();
          const src = await elements[i].getAttribute('src');
          console.log(`  [${i}] Text: "${text?.trim()}" | Src: "${src}"`);
        }
      } catch (error) {
        console.log(`❌ Selector "${selector}": Error - ${error.message}`);
      }
    }
    
    // Wait for user to inspect the page
    console.log('\n⏳ Waiting 10 seconds for manual inspection...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await browser.close();
  }
}

debugSignalPage().catch(console.error);
