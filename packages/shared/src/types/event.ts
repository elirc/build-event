export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type EventCategory =
  | 'conference'
  | 'concert'
  | 'workshop'
  | 'meetup'
  | 'sports'
  | 'theater'
  | 'festival'
  | 'other';

export interface EventSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venueName: string;
  venueCity: string;
  venueState?: string | null;
  coverImageUrl?: string | null;
  cheapestPrice?: number | null;
  organizerName?: string | null;
}
