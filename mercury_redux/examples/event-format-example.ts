// Example output showing the new VenueEvent interface format

export const exampleEventData = {
  "eventVenue": "The Signal",
  "eventArtist": "JASON BOLAND & THE STRAGGLERS - THE LAST KINGS OF BABYLON TOUR — The Signal",
  "eventDate": "10/24/2025",
  "eventLink": "https://www.thesignaltn.com/tickets/jason-boland-and-the-stragglers",
  "eventTime": "8:00 PM",
  "eventImgSrc": "https://images.squarespace-cdn.com/content/v1/63dbff5ff3b011521c76be22/1755556935686-FO1EYVAI5JSHQ2TORCMF/Jason+Boland+%26+The+Stragglers+-+Ticketing.jpg",
  // Additional fields for internal use
  "index": 1,
  "description": "Country music concert featuring Jason Boland & The Stragglers",
  "price": "$35.00 - $45.00",
  "rawText": "JASON BOLAND & THE STRAGGLERS - THE LAST KINGS OF BABYLON TOUR — The Signal\n10/24/2025\n8:00 PM\n$35.00 - $45.00",
  "scrapedAt": "2024-01-15T10:30:00.000Z"
};

// Example of how the data will be saved to different formats
export const exampleSavedData = {
  // JSON format
  json: {
    "scrapedAt": "2024-01-15T10:30:00.000Z",
    "totalItems": 1,
    "venue": "signal",
    "source": "https://www.thesignaltn.com/events",
    "items": [exampleEventData]
  },
  
  // CSV format (first row)
  csv: "Event Venue,Event Artist,Event Date,Event Link,Event Time,Event Image Source,Scraped At\n\"The Signal\",\"JASON BOLAND & THE STRAGGLERS - THE LAST KINGS OF BABYLON TOUR — The Signal\",\"10/24/2025\",\"https://www.thesignaltn.com/tickets/jason-boland-and-the-stragglers\",\"8:00 PM\",\"https://images.squarespace-cdn.com/content/v1/63dbff5ff3b011521c76be22/1755556935686-FO1EYVAI5JSHQ2TORCMF/Jason+Boland+%26+The+Stragglers+-+Ticketing.jpg\",\"2024-01-15T10:30:00.000Z\"",
  
  // Database format
  database: {
    id: 1,
    venue_name: "signal",
    index_number: 1,
    event_venue: "The Signal",
    event_artist: "JASON BOLAND & THE STRAGGLERS - THE LAST KINGS OF BABYLON TOUR — The Signal",
    event_date: "10/24/2025",
    event_time: "8:00 PM",
    event_link: "https://www.thesignaltn.com/tickets/jason-boland-and-the-stragglers",
    event_img_src: "https://images.squarespace-cdn.com/content/v1/63dbff5ff3b011521c76be22/1755556935686-FO1EYVAI5JSHQ2TORCMF/Jason+Boland+%26+The+Stragglers+-+Ticketing.jpg",
    description: "Country music concert featuring Jason Boland & The Stragglers",
    price: "$35.00 - $45.00",
    raw_text: "JASON BOLAND & THE STRAGGLERS - THE LAST KINGS OF BABYLON TOUR — The Signal\n10/24/2025\n8:00 PM\n$35.00 - $45.00",
    scraped_at: "2024-01-15T10:30:00.000Z"
  }
};
