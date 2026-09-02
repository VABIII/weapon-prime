import { Page } from '@playwright/test';
import { VenueEvent, ScrapingConfig, VenueScraperBase } from '../types'
import { DateNormalizer } from "../utils";


export abstract class BaseVenueScraper implements VenueScraperBase {
    protected page: Page;
    protected config: ScrapingConfig;

    constructor(page: Page, config: ScrapingConfig) {
        this.page = page;
        this.config = {
            maxScrollAttempts: 20,
            scrollDelay: 3000,
            retryAttempts: 3,
            ...config
        };
    }

    abstract scrape(): Promise<VenueEvent[]>;

    async scrapeWithRetry(): Promise<VenueEvent[]> {
        let retryCount = 0;
        const maxRetries = this.config.retryAttempts!;

        while (retryCount < maxRetries) {
            try {
                console.log(`🔄 Attempt ${retryCount + 1} of ${maxRetries}`);
                return await this.scrape();
            } catch (error) {
                retryCount++;
                console.log(`❌ Attempt ${retryCount} failed:`, error);

                if (retryCount < maxRetries) {
                    console.log(`🔄 Retrying in 2 seconds...`);
                    await this.page.waitForTimeout(2000);
                } else {
                    console.log(`💥 Max retries reached.`);
                    throw error;
                }
            }
        }
        return [];
    }

    /**
     * Extract text from page using multiple selectors (for fresh context approach)
     */
    protected async extractTextWithPage(page: Page, selectors: string[]): Promise<string> {
        for (const selector of selectors) {
            try {
                const element = page.locator(selector).first();
                if (await element.count() > 0) {
                    const text = await element.textContent();
                    if (text && text.trim()) {
                        return text.trim();
                    }
                }
            } catch (error) {
                // Continue to next selector
                continue;
            }
        }
        return '';
    }

    /**
     * Expand date ranges into individual events
     */
    protected expandDateRanges(events: VenueEvent[]): VenueEvent[] {
        const expandedEvents: VenueEvent[] = [];

        for (const event of events) {
            const dateRange = this.parseDateRange(event.eventDate);

            if (dateRange.isRange) {
                // Create individual events for each day in the range
                for (const date of dateRange.dates) {
                    expandedEvents.push({
                        ...event,
                        eventDate: date
                    });
                }
            } else {
                // Single date, keep as is
                expandedEvents.push(event);
            }
        }

        return expandedEvents;
    }

    /**
     * Parse date range and return individual dates
     */
    private parseDateRange(dateString: string): { isRange: boolean; dates: string[] } {
        // Check for en dash (–) or hyphen (-) patterns like "November 12–13" or "April 29–May 3"
        const rangeMatch = dateString.match(/^(.+?)\s*[–-]\s*(.+)$/);

        if (!rangeMatch) {
            return { isRange: false, dates: [dateString] };
        }

        const startPart = rangeMatch[1].trim();
        const endPart = rangeMatch[2].trim();

        try {
            const startDate = this.parseDate(startPart);
            const endDate = this.parseDate(endPart, startDate?.year, startDate?.month);

            if (!startDate || !endDate) {
                return { isRange: false, dates: [dateString] };
            }

            const dates: string[] = [];
            const current = new Date(startDate.year, startDate.month, startDate.day);
            const end = new Date(endDate.year, endDate.month, endDate.day);

            while (current <= end) {
                const monthName = current.toLocaleString('default', { month: 'long' });
                const day = current.getDate();
                const year = current.getFullYear();
                dates.push(`${monthName} ${day}, ${year}`);
                current.setDate(current.getDate() + 1);
            }

            return { isRange: true, dates };
        } catch (error) {
            console.log(`⚠️ Error parsing date range "${dateString}":`, error);
            return { isRange: false, dates: [dateString] };
        }
    }

    /**
     * Parse a date string like "November 12", "May 3", or just "14" (day only)
     * Automatically determines the correct year based on current date
     */
    private parseDate(dateString: string, fallbackYear?: number, fallbackMonth?: number): { year: number; month: number; day: number } | null {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth(); // 0-based
        const currentDay = now.getDate();

        // First try to match full format like "November 12", "May 3", etc.
        const fullMatch = dateString.match(/^(\w+)\s+(\d+)$/);
        if (fullMatch) {
            const monthName = fullMatch[1];
            const day = parseInt(fullMatch[2]);

            const monthMap: { [key: string]: number } = {
                'january': 0, 'february': 1, 'march': 2, 'april': 3,
                'may': 4, 'june': 5, 'july': 6, 'august': 7,
                'september': 8, 'october': 9, 'november': 10, 'december': 11
            };

            const month = monthMap[monthName.toLowerCase()];
            if (month === undefined || day < 1 || day > 31) return null;

            // Determine the correct year
            const year = this.determineYear(month, day, currentYear, currentMonth, currentDay);

            return { year, month, day };
        }

        // If that fails, try to match just a day number (for ranges like "June 12–14")
        const dayOnlyMatch = dateString.match(/^(\d+)$/);
        if (dayOnlyMatch && fallbackMonth !== undefined) {
            const day = parseInt(dayOnlyMatch[1]);
            if (day < 1 || day > 31) return null;

            // Determine the correct year using the fallback month
            const year = this.determineYear(fallbackMonth, day, currentYear, currentMonth, currentDay);

            return { year, month: fallbackMonth, day };
        }

        return null;
    }

    private determineYear(eventMonth: number, eventDay: number, currentYear: number, currentMonth: number, currentDay: number): number {
        // Create date objects for comparison
        const eventDateThisYear = new Date(currentYear, eventMonth, eventDay);
        const eventDateNextYear = new Date(currentYear + 1, eventMonth, eventDay);
        const currentDate = new Date(currentYear, currentMonth, currentDay);
        const endOfYear = new Date(currentYear, 11, 31); // December 31st

        // If the event date this year is between now and end of year, use current year
        if (eventDateThisYear >= currentDate && eventDateThisYear <= endOfYear) {
            return currentYear;
        }

        // Otherwise, use next year
        return currentYear + 1;
    }

    /**
     * Add year to a date string if it doesn't already have one
     */
    protected addYearToDate(dateString: string): string {
        // If the date already has a year (contains a comma), return as is
        if (dateString.includes(',')) {
            return dateString;
        }

        // Parse the date to determine the correct year
        const parsedDate = this.parseDate(dateString);
        if (!parsedDate) {
            return dateString; // Return original if parsing fails
        }

        const monthName = new Date(parsedDate.year, parsedDate.month, parsedDate.day).toLocaleString('default', { month: 'long' });
        return `${monthName} ${parsedDate.day}, ${parsedDate.year}`;
    }

    /**
     * Clean event data by normalizing dates and adding year to dates
     */
    protected cleanEventDataForOutput(events: VenueEvent[]): VenueEvent[] {
        return events.map(event => ({
            ...event,
            // Normalize the event date to consistent format
            eventDate: DateNormalizer.normalizeDate(event.eventDate)
        }));
    }


    /**
     * Save events using configured methods
     */
    protected async saveEvents(events: VenueEvent[]): Promise<void> {
        if (events.length === 0) {
            console.log('❌ No events to save');
            return;
        }

        // Log first few events to verify
        console.log('🎪 First 3 events:');
        events.slice(0, 3).forEach((event, index) => {
            console.log(`  ${index + 1}: ${event.eventArtist} - ${event.eventDate}`);
        });

        // Expand date ranges into individual events
        const expandedEvents = this.expandDateRanges(events);

        if (expandedEvents.length !== events.length) {
            console.log(`📅 Expanded ${events.length} events to ${expandedEvents.length} individual events`);
        }

        // Clean the data by removing internal properties before saving
        const cleanedEvents = this.cleanEventDataForOutput(expandedEvents);

        //TODO: Fix the save data logic
        // // Dynamically import and save using configured methods
        // const { saveScrapedData } = await import('../database-helpers/index.js');
        // await saveScrapedData(cleanedEvents, this.config.venueName, this.config.saveMethods);
    }

    /**
     * Get basic statistics about scraped events
     */
    getEventStats(events: VenueEvent[]): any {
        const stats = {
            totalEvents: events.length,
            eventsWithArtists: events.filter(e => e.eventArtist && e.eventArtist !== 'Error extracting artist').length,
            eventsWithDates: events.filter(e => e.eventDate && e.eventDate !== 'Error extracting date').length,
            eventsWithTimes: events.filter(e => e.eventTime && e.eventTime !== 'Error extracting time').length,
            eventsWithVenues: events.filter(e => e.eventVenue && e.eventVenue !== '').length,
            eventsWithLinks: events.filter(e => e.eventLink && e.eventLink !== '').length,
            eventsWithImages: events.filter(e => e.eventImgSrc && e.eventImgSrc !== '').length
        };

        console.log('📊 Event Statistics:');
        console.log(`  Total Events: ${stats.totalEvents}`);
        console.log(`  With Artists: ${stats.eventsWithArtists} (${Math.round(stats.eventsWithArtists/stats.totalEvents*100)}%)`);
        console.log(`  With Dates: ${stats.eventsWithDates} (${Math.round(stats.eventsWithDates/stats.totalEvents*100)}%)`);
        console.log(`  With Times: ${stats.eventsWithTimes} (${Math.round(stats.eventsWithTimes/stats.totalEvents*100)}%)`);
        console.log(`  With Venues: ${stats.eventsWithVenues} (${Math.round(stats.eventsWithVenues/stats.totalEvents*100)}%)`);
        console.log(`  With Links: ${stats.eventsWithLinks} (${Math.round(stats.eventsWithLinks/stats.totalEvents*100)}%)`);
        console.log(`  With Images: ${stats.eventsWithImages} (${Math.round(stats.eventsWithImages/stats.totalEvents*100)}%)`);

        return stats;
    }

}













































