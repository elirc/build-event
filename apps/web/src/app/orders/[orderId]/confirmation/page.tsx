import Link from 'next/link';
import { CalendarPlus, PartyPopper, Ticket } from 'lucide-react';

export default function OrderConfirmationPage({ params }: { params: { orderId: string } }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <section className="rounded-lg border border-ink/10 bg-white p-6 text-center shadow-soft">
        <PartyPopper className="mx-auto h-12 w-12 text-clay" />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Order Confirmed</h1>
        <p className="mt-2 text-ink/70">Order {params.orderId} is ready. Your QR tickets are available now.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/my-tickets"
            className="focus-ring flex items-center gap-2 rounded bg-moss px-4 py-3 font-semibold text-white"
          >
            <Ticket className="h-5 w-5" />
            View Tickets
          </Link>
          <a
            href={`data:text/calendar;charset=utf8,${encodeURIComponent(
              'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Event Ticket\nEND:VEVENT\nEND:VCALENDAR',
            )}`}
            download="event.ics"
            className="focus-ring flex items-center gap-2 rounded border border-ink/20 px-4 py-3 font-semibold"
          >
            <CalendarPlus className="h-5 w-5" />
            Add to Calendar
          </a>
        </div>
      </section>
    </main>
  );
}
