import { Search } from 'lucide-react';
import type { EventSummary } from '@ticketing/shared';
import { EventCard } from '@/components/events/EventCard';
import { demoEvents } from '@/lib/demo-data';

interface RawEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venueName: string;
  venueCity: string;
  venueState?: string | null;
  coverImageUrl?: string | null;
  ticketTiers?: Array<{ price: number | string }>;
  organizer?: { organizationName?: string | null };
}

async function getEvents(): Promise<EventSummary[]> {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events`, {
      next: { revalidate: 30 },
    });
    if (!response.ok) throw new Error('API unavailable');
    const data = await response.json();
    return data.items.map(normalizeEvent);
  } catch {
    return demoEvents;
  }
}

export default async function EventsPage() {
  const events = await getEvents();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Find Your Next Event</h1>
            <p className="mt-2 text-ink/70">
              Browse live inventory, reserve tickets, and bring your QR code to the door.
            </p>
          </div>
          <form className="rounded-lg border border-ink/10 bg-white p-4 shadow-soft">
            <label className="text-sm font-medium" htmlFor="search">
              Search
            </label>
            <div className="mt-2 flex items-center gap-2 rounded border border-ink/20 bg-paper px-3 py-2">
              <Search className="h-4 w-4 text-ink/50" />
              <input
                id="search"
                className="w-full bg-transparent outline-none"
                name="search"
                placeholder="Event, venue, city"
              />
            </div>
            <label className="mt-4 block text-sm font-medium" htmlFor="category">
              Category
            </label>
            <select
              id="category"
              name="category"
              className="focus-ring mt-2 w-full rounded border border-ink/20 bg-paper px-3 py-2"
            >
              <option value="">All categories</option>
              <option value="conference">Conference</option>
              <option value="concert">Concert</option>
              <option value="workshop">Workshop</option>
              <option value="theater">Theater</option>
            </select>
            <button className="focus-ring mt-4 w-full rounded bg-ink px-4 py-2 font-semibold text-white">
              Apply Filters
            </button>
          </form>
        </aside>
        <section className="grid gap-4 md:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </section>
      </section>
    </main>
  );
}

function normalizeEvent(event: RawEvent): EventSummary {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    category: String(event.category).toLowerCase() as EventSummary['category'],
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    timezone: event.timezone,
    venueName: event.venueName,
    venueCity: event.venueCity,
    venueState: event.venueState,
    coverImageUrl: event.coverImageUrl,
    cheapestPrice: event.ticketTiers?.[0] ? Number(event.ticketTiers[0].price) : null,
    organizerName: event.organizer?.organizationName,
  };
}
