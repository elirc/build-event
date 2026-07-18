import { CalendarPlus, MapPin } from 'lucide-react';
import type { EventSummary, TicketAvailability } from '@ticketing/shared';
import { EventDateTime } from '@/components/events/EventDateTime';
import { TicketSelector } from '@/components/events/TicketSelector';
import { demoAvailability, demoEvents } from '@/lib/demo-data';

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
  venueAddress?: string | null;
  venueCity: string;
  venueState?: string | null;
  coverImageUrl?: string | null;
  ticketTiers?: Array<{ price: number | string }>;
  organizer?: { organizationName?: string | null };
  organizerName?: string | null;
  cheapestPrice?: number | null;
  scheduleItems?: Array<{
    id: string;
    title: string;
    speaker?: string | null;
    room?: string | null;
  }>;
}

interface RawAvailability {
  id: string;
  name: string;
  description?: string | null;
  price: number | string;
  available: number;
  maxPerOrder: number;
  isPurchasable: boolean;
  statusLabel: string;
  salesStartAt: string | Date;
  salesEndAt: string | Date;
}

async function getEvent(slug: string): Promise<RawEvent> {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${slug}`, {
      next: { revalidate: 30 },
    });
    if (!response.ok) throw new Error('API unavailable');
    return response.json();
  } catch {
    return (demoEvents.find((event) => event.slug === slug) ?? demoEvents[0]) as RawEvent;
  }
}

async function getAvailability(eventId: string): Promise<TicketAvailability[]> {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}/availability`, {
      next: { revalidate: 10 },
    });
    if (!response.ok) throw new Error('API unavailable');
    const data = (await response.json()) as RawAvailability[];
    return data.map((tier) => ({ ...tier, price: Number(tier.price) }));
  } catch {
    return demoAvailability;
  }
}

export default async function EventDetailPage({ params }: { params: { slug: string } }) {
  const rawEvent = await getEvent(params.slug);
  const event = normalizeEvent(rawEvent);
  const availability = await getAvailability(rawEvent.id ?? event.id);
  const scheduleItems = rawEvent.scheduleItems ?? [];

  return (
    <main>
      <section className="relative min-h-[430px] overflow-hidden">
        <img
          src={event.coverImageUrl ?? demoEvents[0].coverImageUrl!}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent" />
        <div className="relative mx-auto flex min-h-[430px] max-w-7xl items-end px-4 pb-8 text-white">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-marigold">
              {event.category}
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight md:text-6xl">{event.title}</h1>
            <div className="mt-4 text-white/90">
              <EventDateTime startsAt={event.startsAt} timezone={event.timezone} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-semibold">About</h2>
            <p className="mt-3 leading-7 text-ink/75">{event.description}</p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Venue</h2>
            <div className="mt-3 flex items-start gap-3 rounded-lg border border-ink/10 bg-white p-4">
              <MapPin className="mt-1 h-5 w-5 text-moss" />
              <div>
                <p className="font-semibold">{event.venueName}</p>
                <p className="text-ink/70">
                  {rawEvent.venueAddress ?? `${event.venueCity}, ${event.venueState ?? ''}`}
                </p>
              </div>
            </div>
          </div>
          {scheduleItems.length > 0 && (
            <div>
              <h2 className="text-2xl font-semibold">Schedule</h2>
              <div className="mt-3 space-y-3">
                {scheduleItems.map((item) => (
                  <div key={item.id} className="rounded-lg border border-ink/10 bg-white p-4">
                    <p className="font-semibold">{item.title}</p>
                    {item.speaker && <p className="text-sm text-ink/60">{item.speaker}</p>}
                    <p className="mt-2 text-sm text-ink/70">{item.room}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-lg border border-ink/10 bg-white p-4 shadow-soft">
            <div className="mb-4 flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-clay" />
              <h2 className="text-xl font-semibold">Tickets</h2>
            </div>
            <TicketSelector tiers={availability} />
          </div>
        </aside>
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
    cheapestPrice: event.ticketTiers?.[0] ? Number(event.ticketTiers[0].price) : event.cheapestPrice,
    organizerName: event.organizer?.organizationName ?? event.organizerName,
  };
}
