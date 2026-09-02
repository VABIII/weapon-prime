// Debug script to check Tivoli main page and links
const { chromium } = require('playwright');

async function debugTivoliMainPage() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    console.log('🔍 Debugging Tivoli main page...');
    
    // Go to the main Tivoli events page
    await page.goto('https://tivolichattanooga.com/upcoming-events', { timeout: 10000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 });
    
    console.log('📄 Page title:', await page.title());
    
    // Check for event links
    const eventLinks = await page.locator('.venue-event__title-link').all();
    console.log(`\n🎯 Found ${eventLinks.length} event links`);
    
    for (let i = 0; i < Math.min(eventLinks.length, 3); i++) {
      const href = await eventLinks[i].getAttribute('href');
      const text = await eventLinks[i].textContent();
      console.log(`  [${i}] Text: "${text?.trim()}" | Href: "${href}"`);
    }
    
    // Try clicking on the first link to see what happens
    if (eventLinks.length > 0) {
      console.log('\n🔗 Clicking on first event link...');
      await eventLinks[0].click();
      await page.waitForLoadState('domcontentloaded', { timeout: 10000 });
      console.log('📄 New page title:', await page.title());
      
      // Check for content on the event page
      const contentSelectors = [
        'h1', 'h2', 'h3', '.title', '.event-title', '.artist', '.date', '.time'
      ];
      
      for (const selector of contentSelectors) {
        try {
          const elements = await page.locator(selector).all();
          if (elements.length > 0) {
            console.log(`\n✅ Found content with selector "${selector}": ${elements.length} elements`);
            for (let i = 0; i < Math.min(elements.length, 2); i++) {
              const text = await elements[i].textContent();
              console.log(`  [${i}] Text: "${text?.trim()}"`);
            }
          }
        } catch (error) {
          // Ignore errors
        }
      }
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

debugTivoliMainPage().catch(console.error);
