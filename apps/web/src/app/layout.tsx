import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, QrCode, Ticket, UserRoundPlus } from 'lucide-react';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Event Ticketing',
  description: 'Ticketing, reservations, QR check-in, and organizer tools.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <header className="border-b border-ink/10 bg-paper/90 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
              <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
                <Ticket className="h-5 w-5 text-clay" />
                Event Ticketing
              </Link>
              <nav className="flex items-center gap-1 text-sm">
                <Link className="rounded p-2 hover:bg-white" href="/">
                  <CalendarDays className="h-5 w-5" aria-label="Events" />
                </Link>
                <Link className="rounded p-2 hover:bg-white" href="/my-tickets">
                  <QrCode className="h-5 w-5" aria-label="My tickets" />
                </Link>
                <Link className="rounded p-2 hover:bg-white" href="/organizer/events/new">
                  <UserRoundPlus className="h-5 w-5" aria-label="Create event" />
                </Link>
              </nav>
            </div>
          </header>
          {children}
        </Providers>
      </body>
    </html>
  );
}
