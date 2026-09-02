// Centralized date normalization utility for venue scrapers

/**
 * Normalizes various date formats to a consistent "Month Day, Year" format
 * Handles formats like:
 * - "Event date & time Oct 16, 202508:00 PM (UTC-400) America/New_York"
 * - "Oct 16, 2025"
 * - "October 16, 2025"
 * - "Dec 4, 2025"
 * - "2025-12-04"
 * - "12/04/2025"
 * - And many other common formats
 */
export class DateNormalizer {
    private static monthMap: { [key: string]: string } = {
        'jan': 'January', 'feb': 'February', 'mar': 'March', 'apr': 'April',
        'may': 'May', 'jun': 'June', 'jul': 'July', 'aug': 'August',
        'sep': 'September', 'oct': 'October', 'nov': 'November', 'dec': 'December',
        'january': 'January', 'february': 'February', 'march': 'March', 'april': 'April',
        'june': 'June', 'july': 'July', 'august': 'August',
        'september': 'September', 'october': 'October', 'november': 'November', 'december': 'December'
    };

    /**
     * Normalizes a date string to "Month Day, Year" format
     * @param dateString - The raw date string from scraping
     * @returns Normalized date string in "Month Day, Year" format
     */
    public static normalizeDate(dateString: string): string {
        if (!dateString || dateString.trim() === '') {
            return dateString;
        }

        try {
            // Clean the input string
            let cleaned = dateString.trim();

            // Handle the specific problematic format: "Event date & time Oct 16, 202508:00 PM (UTC-400) America/New_York"
            if (cleaned.includes('Event date & time')) {
                cleaned = this.extractDateFromEventString(cleaned);
            }

            // Try to parse as a Date object first (handles ISO dates, etc.)
            const parsedDate = this.tryParseAsDate(cleaned);
            if (parsedDate) {
                return this.formatDate(parsedDate);
            }

            // Try various regex patterns for different date formats
            const normalized = this.tryRegexPatterns(cleaned);
            if (normalized) {
                return normalized;
            }

            // If all else fails, return the original string
            console.log(`⚠️ Could not normalize date: "${dateString}"`);
            return dateString;

        } catch (error) {
            console.log(`⚠️ Error normalizing date "${dateString}":`, error);
            return dateString;
        }
    }

    /**
     * Extracts date from the specific "Event date & time" format
     */
    private static extractDateFromEventString(eventString: string): string {
        // Pattern: "Event date & time Oct 16, 202508:00 PM (UTC-400) America/New_York"
        // Extract: "Oct 16, 2025"
        const match = eventString.match(/Event date & time\s+(\w+)\s+(\d+),\s*(\d{4})/i);
        if (match) {
            const [, month, day, year] = match;
            return `${month} ${day}, ${year}`;
        }

        return eventString;
    }

    /**
     * Try to parse the string as a JavaScript Date object
     */
    private static tryParseAsDate(dateString: string): Date | null {
        try {
            // For ISO dates, parse components manually to avoid timezone issues
            if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(dateString)) {
                const [year, month, day] = dateString.split('-').map(Number);
                const date = new Date(year, month - 1, day); // month is 0-based
                return date;
            }

            // Only try Date constructor for dates that clearly have years
            if (dateString.includes(',')) {
                const date = new Date(dateString);
                // Check if the date is valid
                if (!isNaN(date.getTime())) {
                    return date;
                }
            }
        } catch (error) {
            // Continue to other methods
        }
        return null;
    }

    /**
     * Try various regex patterns to extract and normalize dates
     */
    private static tryRegexPatterns(dateString: string): string | null {
        const patterns = [
            // "Oct 16, 2025" or "October 16, 2025"
            /^(\w+)\s+(\d+),\s*(\d{4})$/i,
            // "Oct 16" or "October 16" (assume current year)
            /^(\w+)\s+(\d+)$/i,
            // "16 Oct 2025" or "16 October 2025"
            /^(\d+)\s+(\w+)\s+(\d{4})$/i,
            // "16 Oct" or "16 October" (assume current year)
            /^(\d+)\s+(\w+)$/i,
            // "2025-10-16" (ISO format)
            /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
            // "10/16/2025" (US format)
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
            // "16/10/2025" (EU format)
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
            // "Oct 16, 2025 8:00 PM" (with time)
            /^(\w+)\s+(\d+),\s*(\d{4})\s+\d+:\d+\s*(AM|PM)?/i,
            // "October 16, 2025 8:00 PM" (with time)
            /^(\w+)\s+(\d+),\s*(\d{4})\s+\d+:\d+\s*(AM|PM)?/i
        ];

        for (const pattern of patterns) {
            const match = dateString.match(pattern);
            if (match) {
                return this.buildNormalizedDate(match, pattern);
            }
        }

        return null;
    }

    /**
     * Build normalized date string from regex match
     */
    private static buildNormalizedDate(match: RegExpMatchArray, pattern: RegExp): string {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        const currentDay = now.getDate();

        let month: string;
        let day: string;
        let year: string;

        if (pattern.source.includes('(\\d{4})-(\\d{1,2})-(\\d{1,2})')) {
            // ISO format: "2025-10-16"
            [, year, month, day] = match;
            const monthNum = parseInt(month);
            month = this.getMonthName(monthNum - 1); // Convert to 0-based month
            // Keep day as string to avoid any parsing issues
        } else if (pattern.source.includes('(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})')) {
            // US/EU format: "10/16/2025" or "16/10/2025"
            const [, part1, part2, part3] = match;
            // Assume US format (MM/DD/YYYY) unless day > 12
            if (parseInt(part1) > 12) {
                // EU format: DD/MM/YYYY
                day = part1;
                month = this.getMonthName(parseInt(part2) - 1);
                year = part3;
            } else {
                // US format: MM/DD/YYYY
                month = this.getMonthName(parseInt(part1) - 1);
                day = part2;
                year = part3;
            }
        } else if (pattern.source.includes('(\\d+)\\s+(\\w+)')) {
            // "16 Oct 2025" or "16 Oct"
            const [, dayPart, monthStr, yearPart] = match;
            day = dayPart;
            year = yearPart;
            month = this.normalizeMonthName(monthStr);
            if (!year) {
                // Determine the correct year based on current date
                // If the month/day is in the past this year, use next year
                const eventMonth = this.getMonthIndex(month);
                const eventDay = parseInt(day);

                if (eventMonth < currentMonth || (eventMonth === currentMonth && eventDay < currentDay)) {
                    year = (currentYear + 1).toString();
                } else {
                    year = currentYear.toString();
                }
            }
        } else {
            // "Oct 16, 2025" or "Oct 16"
            const [, monthStr, dayPart, yearPart] = match;
            day = dayPart;
            year = yearPart;
            month = this.normalizeMonthName(monthStr);
            if (!year) {
                // Determine the correct year based on current date
                // If the month/day is in the past this year, use next year
                const eventMonth = this.getMonthIndex(month);
                const eventDay = parseInt(day);

                if (eventMonth < currentMonth || (eventMonth === currentMonth && eventDay < currentDay)) {
                    year = (currentYear + 1).toString();
                } else {
                    year = currentYear.toString();
                }
            }
        }

        // Ensure we have a valid year
        if (!year || year.length !== 4) {
            year = currentYear.toString();
        }

        return `${month} ${day}, ${year}`;
    }

    /**
     * Normalize month name to full month name
     */
    private static normalizeMonthName(monthStr: string): string {
        const normalized = monthStr.toLowerCase();
        return this.monthMap[normalized] || monthStr;
    }

    /**
     * Get month name from month number (0-based)
     */
    private static getMonthName(monthIndex: number): string {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months[monthIndex] || 'January';
    }

    /**
     * Get month index (0-based) from month name
     */
    private static getMonthIndex(monthName: string): number {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months.indexOf(monthName);
    }

    /**
     * Format a Date object to "Month Day, Year" format
     */
    private static formatDate(date: Date): string {
        const month = date.toLocaleString('default', { month: 'long' });
        const day = date.getDate();
        const year = date.getFullYear();
        return `${month} ${day}, ${year}`;
    }

    /**
     * Batch normalize multiple date strings
     */
    public static normalizeDates(dateStrings: string[]): string[] {
        return dateStrings.map(date => this.normalizeDate(date));
    }
}
