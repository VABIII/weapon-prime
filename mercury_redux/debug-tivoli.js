// Debug script to inspect Tivoli page structure
const { chromium } = require('playwright');

async function debugTivoliPage() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    console.log('🔍 Debugging Tivoli page structure...');
    
    // Go to a specific Tivoli event page
    await page.goto('https://tivolichattanooga.com/upcoming-events/venue-event/f361938f-019a-4a38-841f-20d6828c6d20', { timeout: 10000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 });
    
    console.log('📄 Page title:', await page.title());
    
    // Check for various selectors
    const selectors = [
      'div.ve-page__venue > div.ve-page__detail-value > span',
      '.ve-page__title',
      'div.ve-page__dates > div.ve-page__detail-value',
      'div.ve-page__time > div.ve-page__detail-value',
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

debugTivoliPage().catch(console.error);
