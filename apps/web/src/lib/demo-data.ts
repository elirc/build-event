import type { EventSummary, TicketAvailability } from '@ticketing/shared';

export const demoEvents: EventSummary[] = [
  {
    id: 'demo-techconf',
    slug: 'techconf-2026',
    title: 'TechConf 2026',
    description: 'Three days of talks, workshops, and practical engineering sessions.',
    category: 'conference',
    startsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    endsAt: new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString(),
    timezone: 'America/Chicago',
    venueName: 'Madison Convention Center',
    venueCity: 'Madison',
    venueState: 'WI',
    coverImageUrl:
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=80',
    cheapestPrice: 149,
    organizerName: 'TechConf Events',
  },
  {
    id: 'demo-jazz',
    slug: 'jazz-night-grand',
    title: 'Jazz Night at The Grand',
    description: 'An intimate evening of jazz with reserved seating and local artists.',
    category: 'concert',
    startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    endsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
    timezone: 'America/Chicago',
    venueName: 'The Grand Theater',
    venueCity: 'Madison',
    venueState: 'WI',
    coverImageUrl:
      'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1400&q=80',
    cheapestPrice: 35,
    organizerName: 'TechConf Events',
  },
];

export const demoAvailability: TicketAvailability[] = [
  {
    id: 'early-bird',
    name: 'Early Bird',
    description: 'Limited early pricing',
    price: 149,
    available: 42,
    maxPerOrder: 4,
    isPurchasable: true,
    statusLabel: 'Available',
    salesStartAt: new Date().toISOString(),
    salesEndAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'vip',
    name: 'VIP',
    description: 'Speaker dinner and premium seating',
    price: 599,
    available: 8,
    maxPerOrder: 2,
    isPurchasable: true,
    statusLabel: 'Only 8 left',
    salesStartAt: new Date().toISOString(),
    salesEndAt: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
  },
];
