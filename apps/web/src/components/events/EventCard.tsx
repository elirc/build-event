import Link from 'next/link';
import { MapPin, Ticket } from 'lucide-react';
import type { EventSummary } from '@ticketing/shared';
import { EventDateTime } from './EventDateTime';

export function EventCard({ event }: { event: EventSummary }) {
  return (
    <article className="overflow-hidden rounded-lg border border-ink/10 bg-white shadow-soft">
      <Link href={`/events/${event.slug}`} className="block">
        <img
          src={event.coverImageUrl ?? fallbackImage(event.category)}
          alt=""
          className="h-48 w-full object-cover"
        />
      </Link>
      <div className="space-y-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-clay">{event.category}</p>
            <Link href={`/events/${event.slug}`} className="mt-1 block text-xl font-semibold">
              {event.title}
            </Link>
          </div>
          <div className="rounded bg-paper px-2 py-1 text-sm font-semibold">
            {event.cheapestPrice ? `From $${event.cheapestPrice}` : 'Free'}
          </div>
        </div>
        <p className="line-clamp-2 text-sm text-ink/70">{event.description}</p>
        <EventDateTime startsAt={event.startsAt} timezone={event.timezone} />
        <div className="flex items-center justify-between gap-3 text-sm text-ink/70">
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4 text-moss" />
            {event.venueCity}
            {event.venueState ? `, ${event.venueState}` : ''}
          </span>
          <span className="flex items-center gap-1">
            <Ticket className="h-4 w-4 text-marigold" />
            {event.organizerName}
          </span>
        </div>
      </div>
    </article>
  );
}

function fallbackImage(category: string) {
  if (category === 'concert') {
    return 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1400&q=80';
  }
  return 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=80';
}
