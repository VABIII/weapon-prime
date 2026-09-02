// Debug script to check Signal links
const { chromium } = require('playwright');

async function debugSignalLinks() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    console.log('🔍 Debugging Signal links collection...');
    
    // Go to the main Signal tickets page
    await page.goto('https://www.thesignaltn.com/tickets', { timeout: 10000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 });
    
    console.log('📄 Page title:', await page.title());
    
    // Check for event buttons
    const eventButtons = await page.locator('.eventlist-button').all();
    console.log(`\n🎯 Found ${eventButtons.length} event buttons`);
    
    for (let i = 0; i < Math.min(eventButtons.length, 5); i++) {
      const href = await eventButtons[i].getAttribute('href');
      const text = await eventButtons[i].textContent();
      console.log(`  [${i}] Text: "${text?.trim()}" | Href: "${href}"`);
    }
    
    // Wait for inspection
    console.log('\n⏳ Waiting 10 seconds for manual inspection...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await browser.close();
  }
}

debugSignalLinks().catch(console.error);
