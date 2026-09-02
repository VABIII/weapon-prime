// Data validation and utility functions

export function validateEventData(event: any): boolean {
  const requiredFields = ['eventArtist', 'eventDate'];
  return requiredFields.every(field => event[field] && event[field].trim() !== '');
}

export function cleanEventData(event: any): any {
  return {
    ...event,
    eventVenue: event.eventVenue?.trim() || 'Unknown Venue',
    eventArtist: event.eventArtist?.trim() || 'Unknown Artist',
    eventDate: event.eventDate?.trim() || 'No date',
    eventTime: event.eventTime?.trim() || 'No time',
    eventLink: event.eventLink?.trim() || '',
    eventImgSrc: event.eventImgSrc?.trim() || '',
    description: event.description?.trim() || '',
  };
}
