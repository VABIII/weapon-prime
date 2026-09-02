export type VenueMeta = {
  slug: string;
  venueGuid: string;
  venueNames: string[];
  displayName: string;
  logoSrc: string;
  heroImgUrl: string;
  address1: string;
  address2: string;
  phoneNumber: string;
  venueLinkTitle: string;
  venueUrl: string;
  dirUrl: string;
};

export const VENUE_META_LIST: VenueMeta[] = [
  {
    slug: 'walker',
    venueGuid: '11111111-1111-4111-8111-111111110005',
    venueNames: ['The Walker Theatre'],
    displayName: 'The Walker Theatre',
    logoSrc: '/walker_logo_no_bg_md.png',
    heroImgUrl: '/walker_theatre_bg_img.jpg',
    address1: '399 McCallie Ave',
    address2: 'Chattanooga, TN 37402',
    phoneNumber: '(423) 757-5580',
    venueLinkTitle: 'Visit The Walker',
    venueUrl: 'https://tivolichattanooga.com/walker',
    dirUrl: 'https://www.google.com/maps/dir//399+McCallie+Ave,+Chattanooga,+TN+37402',
  },
  {
    slug: 'soldier',
    venueGuid: '11111111-1111-4111-8111-111111110004',
    venueNames: ['Soldiers and Sailors Memorial Auditorium'],
    displayName: 'Soldiers and Sailors Memorial Auditorium',
    logoSrc: '/soldiers_logo_w_bg_md.png',
    heroImgUrl: '/memorial_bg_img.jpg',
    address1: '399 McCallie Ave',
    address2: 'Chattanooga, TN 37402',
    phoneNumber: '(423) 757-5580',
    venueLinkTitle: 'Visit Memorial Auditorium',
    venueUrl: 'https://tivolichattanooga.com/memorial_auditorium',
    dirUrl: 'https://www.google.com/maps/dir//399+McCallie+Ave,+Chattanooga,+TN+37402',
  },
  {
    slug: 'signal',
    venueGuid: '11111111-1111-4111-8111-111111110001',
    venueNames: ['The Signal'],
    displayName: 'The Signal',
    logoSrc: '/signal_logo_w_bg_md_white.png',
    heroImgUrl: '/signal_bg_img.gif',
    address1: '21 Choo Choo Ave',
    address2: 'Chattanooga, TN 37402',
    phoneNumber: '(423) 498-4700',
    venueLinkTitle: 'Visit The Signal',
    venueUrl: 'https://www.thesignaltn.com/',
    dirUrl: 'https://www.google.com/maps?daddr=21+Choo+Choo+Ave,+Chattanooga,+TN+37402',
  },
  {
    slug: 'caverns',
    venueGuid: '11111111-1111-4111-8111-111111110007',
    venueNames: ['The Caverns'],
    displayName: 'The Caverns',
    logoSrc: '/caverns_logo_w_bg.png',
    heroImgUrl: '/caverns.jpg',
    address1: '555 Charlie Roberts Rd',
    address2: 'Pelham, TN 37366',
    phoneNumber: '(931) 516-9724',
    venueLinkTitle: 'Visit The Caverns',
    venueUrl: 'https://www.thecaverns.com/shows',
    dirUrl: 'https://www.google.com/maps/place/The+Caverns',
  },
  {
    slug: 'barkinglegs',
    venueGuid: '11111111-1111-4111-8111-111111110002',
    venueNames: ['Barking Legs Theater', 'The Barking Legs Theater'],
    displayName: 'Barking Legs Theater',
    logoSrc: '/barking_legs_logo_w_bg.png',
    heroImgUrl: '/barking_legs_2.jpg',
    address1: '1501 Long St',
    address2: 'Chattanooga, TN 37408',
    phoneNumber: '(423) 541-5300',
    venueLinkTitle: 'Visit The Barking Legs Theater',
    venueUrl: 'https://www.barkinglegs.org/',
    dirUrl: 'https://www.google.com/maps/place/Barking+Legs+Theater',
  },
  {
    slug: 'barrelhouse',
    venueGuid: '11111111-1111-4111-8111-111111110003',
    venueNames: ['Barrelhouse Ballroom', 'The Barrel House Ball Room'],
    displayName: 'Barrelhouse Ballroom',
    logoSrc: '/barrelhouse_logo_w_bg.png',
    heroImgUrl: '/barrelhouse.jpg',
    address1: '1501 Long St',
    address2: 'Chattanooga, TN 37408',
    phoneNumber: '(423) 541-5300',
    venueLinkTitle: 'Visit Barrelhouse Ballroom',
    venueUrl: 'https://www.barrelhouseballroom.com/',
    dirUrl: 'https://www.google.com/maps/place/Barrelhouse+Ballroom',
  },
  {
    slug: 'tivoli',
    venueGuid: '11111111-1111-4111-8111-111111110006',
    venueNames: ['The Tivoli Theatre'],
    displayName: 'The Tivoli Theatre',
    logoSrc: '/tivoli_logo_w_bg_md.png',
    heroImgUrl: '/tivoli_theatre_bg_img.jpg',
    address1: '709 Broad St.',
    address2: 'Chattanooga, TN 37402',
    phoneNumber: '(423) 757-5580',
    venueLinkTitle: 'Visit The Tivoli',
    venueUrl: 'https://tivolichattanooga.com/tivoli_theatre',
    dirUrl: 'https://www.google.com/maps/dir//709+Broad+St,+Chattanooga,+TN+37402',
  },
];

export const VENUE_BY_SLUG = Object.fromEntries(VENUE_META_LIST.map((v) => [v.slug, v]));

/** Legacy/alternate slugs → canonical slug */
export const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  'barking-legs': 'barkinglegs',
  soldiers: 'soldier',
  memorial: 'soldier',
};

export function resolveVenueSlug(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const lower = raw.toLowerCase();
  if (VENUE_BY_SLUG[lower]) return lower;
  return LEGACY_SLUG_REDIRECTS[lower];
}

export function venueLogoForName(venueName: string | undefined): string | undefined {
  if (!venueName) return undefined;
  const meta = VENUE_META_LIST.find((v) => v.venueNames.includes(venueName));
  return meta?.logoSrc;
}

export function venueSlugForGuid(venueGuid: string | undefined): string | undefined {
  if (!venueGuid) return undefined;
  return VENUE_META_LIST.find((v) => v.venueGuid === venueGuid)?.slug;
}

export function venueMetaForEvent(venueGuid: string, venueName: string): VenueMeta | undefined {
  return (
    VENUE_META_LIST.find((v) => v.venueGuid === venueGuid) ??
    VENUE_META_LIST.find((v) => v.venueNames.includes(venueName))
  );
}
