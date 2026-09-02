import { Page } from '@playwright/test';
import { BaseVenueScraper } from "../scraperBase";
import { VenueEvent, ScrapingConfig } from "../../types";
import { DateNormalizer } from "../../utils";

export class TivoliScraper extends BaseVenueScraper {
    constructor(page: Page, config: ScrapingConfig) {
        super(page, config);
    }

    async scrape(): Promise<VenueEvent[]> {
        return await this.scrapeWithLinkList()
    }

    private async scrapeWithLinkList(): Promise<VenueEvent[]> {
        console.log(`Starting ${this.config.venueName} venue scraping with link collection...`);

        await this.page.goto(this.config.baseUrl);

        await this.page.waitForSelector(this.config.eventSelector, { timeout: 10000 });

        const eventLinks = await this.collectEventLinks();
        console.log(`Found ${eventLinks.length} event links`);

        const allEvents: VenueEvent[] = [];

        if (eventLinks.length > 0) {
            for (let i = 0; i < eventLinks.length; i++) {
                const link = eventLinks[i];

                console.log(`Scraping event ${i + 1}/${eventLinks.length}: ${link}`);

                try {
                    const event = await this.scrapeSingleEventData(link, i);
                    allEvents.push(event);
                }
                catch (error) {
                    console.log(`Error scraping event ${i + 1}:`, error);
                    allEvents.push({
                        eventVenue: this.config.venueName,
                        eventArtist: 'Error extracting artist',
                        eventDate: 'Error extracting date',
                        eventLink: link,
                        eventTime: 'Error extracting time',
                        eventImgSrc: ''
                    });
                }
            }
        }

        console.log(`Total events collected: ${allEvents.length}`);

        return allEvents;
    }

    private async collectEventLinks(): Promise<string[]> {
        const links = await this.page.locator(this.config.eventSelector).all();
        const eventLinks: string[] = [];

        for (const link of links) {
            try {
                const href = await link.getAttribute('href');
                if (href) {
                    let fullLink = href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
                    // Fix Tivoli URLs by removing '/upcoming-events' from the path
                    if (this.config.venueName === 'tivoli' && fullLink.includes('/upcoming-events/venue-event/')) {
                        fullLink = fullLink.replace('/upcoming-events/venue-event/', '/venue-event/');
                    }

                    eventLinks.push(fullLink);
                }
            } catch (error) {
                console.log('Error getting link attribute:', error);
            }
        }
        return eventLinks;
    }

    private async scrapeSingleEventData(eventLink: string, index: number): Promise<VenueEvent> {
        const browser = this.page.context().browser();
        if (!browser) {
            throw new Error('Browser instance not available');
        }

        const eventContext = await browser.newContext();
        const eventPage = await eventContext.newPage();

        try {
            await eventPage.goto(eventLink, { timeout: 15000 });
            await eventPage.waitForLoadState('domcontentloaded', { timeout: 15000 });

            const eventData = await this.extractTivoliEventData(eventPage, eventLink, index);

            return eventData;
        } finally {
            await eventContext.close();
        }

    }
    private async extractTivoliEventData(page: Page, eventLink: string, index: number): Promise<VenueEvent> {
        try {
            const artist = await this.extractTextWithPage(page, ['.ve-page__title']);
            const rawDate = await this.extractTextWithPage(page, ['div.ve-page__dates > div.ve-page__detail-value']);
            const date = DateNormalizer.normalizeDate(rawDate);
            const time = await this.extractTextWithPage(page, ['div.ve-page__time > div.ve-page__detail-value']);
            const venue = await this.extractTextWithPage(page, ['div.ve-page__venue > div.ve-page__detail-value > span']);

            let imageSrc = '';
            try {
                // Find the element using the XPath equivalent CSS selector
                const styleElement = page.locator('body > div:first-child > div > div > div > main > div > div > div > div:first-child > div:first-child').first();

                if (await styleElement.count() > 0) {
                    const styleAttribute = await styleElement.getAttribute('style');

                    if (styleAttribute) {
                        // Extract URL from style attribute between parentheses
                        const openParenIndex = styleAttribute.indexOf('(');
                        const closeParenIndex = styleAttribute.indexOf(')');

                        if (openParenIndex !== -1 && closeParenIndex !== -1 && openParenIndex < closeParenIndex) {
                            imageSrc = styleAttribute.substring(openParenIndex + 1, closeParenIndex).replace(/['"]/g, '');
                        }
                    }
                }

                // Fallback to regular img selector if the style extraction fails
                if (!imageSrc) {
                    const imageElement = page.locator('img').first();
                    if (await imageElement.count() > 0) {
                        imageSrc = await imageElement.getAttribute('src') || '';
                    }
                }
            } catch (error) {
                console.log('Error extracting Tivoli image:', error);
            }

            return {
                eventVenue: venue.trim() || 'Tivoli Theatre',
                eventArtist: artist.trim(),
                eventDate: date.trim(),
                eventLink: eventLink,
                eventTime: time.trim(),
                eventImgSrc: imageSrc.trim()
            };
        } catch (error) {
            console.log(`Error extracting Tivoli event data:`, error);
            throw error;
        }
    }



}














































