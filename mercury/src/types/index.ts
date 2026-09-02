export interface VenueEvent {
    eventVenue: string;
    eventArtist: string;
    eventDate: string;
    eventLink: string;
    eventTime: string;
    eventImgSrc: string;
}

export interface ScrapingConfig {
    venueName: string;
    baseUrl: string;
    eventSelector: string;
    maxScrollAttempts?: number;
    scrollDelay?: number;
    saveMethods: string[];
    retryAttempts?: number;
    scrapingStrategy?: 'infinite-scroll' | 'link-collection' | 'caverns-hybrid';
}

export interface VenueScraperBase {
    scrape(): Promise<VenueEvent[]>;
    scrapeWithRetry(): Promise<VenueEvent[]>;
    getEventStats(events: VenueEvent[]): any;
}












































