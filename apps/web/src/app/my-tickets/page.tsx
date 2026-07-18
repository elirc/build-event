import { CheckCircle2, QrCode } from 'lucide-react';
import { EventDateTime } from '@/components/events/EventDateTime';
import { demoEvents } from '@/lib/demo-data';

interface TicketView {
  id: string;
  status: string;
  attendeeName: string;
  qrCodeDataUrl?: string | null;
  event: {
    title: string;
    startsAt: string;
    timezone: string;
  };
  tier: {
    name: string;
  };
  seat?: {
    label: string;
  } | null;
}

async function getTickets() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tickets/mine`, {
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('API unavailable');
    return response.json();
  } catch {
    return [
      {
        id: 'demo-ticket-1',
        status: 'VALID',
        attendeeName: 'Alex Rivera',
        qrCodeDataUrl: demoQr(),
        event: demoEvents[0],
        tier: { name: 'Early Bird' },
      },
    ];
  }
}

export default async function MyTicketsPage() {
  const tickets = await getTickets();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">My Tickets</h1>
      <div className="mt-6 space-y-4">
        {(tickets as TicketView[]).map((ticket) => (
          <article key={ticket.id} className="overflow-hidden rounded-lg border border-ink/10 bg-white shadow-soft">
            <div className="bg-ink p-4 text-white">
              <h2 className="text-xl font-semibold">{ticket.event.title}</h2>
              <div className="mt-1 text-sm text-white/80">
                <EventDateTime startsAt={ticket.event.startsAt} timezone={ticket.event.timezone} />
              </div>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-[1fr_150px]">
              <div>
                <p className="text-sm text-ink/50">Ticket</p>
                <p className="font-semibold">{ticket.tier.name}</p>
                <p className="mt-3 text-sm text-ink/50">Attendee</p>
                <p>{ticket.attendeeName}</p>
                {ticket.seat && (
                  <>
                    <p className="mt-3 text-sm text-ink/50">Seat</p>
                    <p>{ticket.seat.label}</p>
                  </>
                )}
              </div>
              <div className="flex flex-col items-center justify-center">
                {ticket.status === 'CHECKED_IN' ? (
                  <CheckCircle2 className="h-24 w-24 text-moss" />
                ) : ticket.qrCodeDataUrl ? (
                  <img src={ticket.qrCodeDataUrl} alt="Ticket QR code" className="h-32 w-32" />
                ) : (
                  <QrCode className="h-24 w-24 text-ink/30" />
                )}
                <p className="mt-2 text-xs uppercase tracking-wide text-ink/50">{ticket.status}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

function demoQr() {
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="white"/><path d="M16 16h40v40H16zM104 16h40v40h-40zM16 104h40v40H16z" fill="black"/><path d="M72 72h16v16H72zM96 72h16v16H96zM72 104h16v16H72zM120 104h24v24h-24zM96 128h16v16H96z" fill="black"/></svg>',
  )}`;
}
