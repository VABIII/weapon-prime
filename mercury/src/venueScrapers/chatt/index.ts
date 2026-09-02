import { VenueEvent, ScrapingConfig } from "../../types";


export const VENUE_CONFIGS = {
    signal: {
        venueName: 'signal',
        baseUrl: 'https://www.thesignaltn.com',
        eventSelector: '.eventlist-button',
        maxScrollAttempts: 1,
        scrollDelay: 1000,
        scrapingStrategy: 'link-collection' as const
    },
    tivoli: {
        venueName: 'tivoli',
        baseUrl: 'https://tivolichattanooga.com/upcoming-events',
        eventSelector: '.venue-event__title-link',
        maxScrollAttempts: 1,
        scrollDelay: 1000,
        scrapingStrategy: 'link-collection' as const
    },
};
















































