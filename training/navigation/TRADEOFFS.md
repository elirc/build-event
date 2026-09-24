# Senior trade-offs: "Why?" drills

For each decision, fill in the template **before** reading `_answers/navigation-tradeoffs.md`:
Problem → naive approach → where it fails → options A/B/C → trade-offs → choice → failure modes → how it's tested → how it's monitored → when to revisit.

## T1. Inventory as counters on `TicketTier`, not rows per ticket
`schema.prisma:140-164` stores `totalCapacity`, `soldCount`, `reservedCount`, `version`. Tickets are created only at payment (`order.service.ts:75-86`).
Alternatives: pre-created ticket rows claimed with `SKIP LOCKED`, counters in Redis, sharded counters. Why counters here? When does that stop being right?

## T2. A 10-minute hold with an expiry sweep, not "pay first, then allocate"
`CHECKOUT_SESSION_TIMEOUT_MINUTES = 10` (`limits.ts:2`), `expiresAt` on `Order`, and a release job (`expire-pending-orders.ts`).
What does the hold buy the buyer, and what does it cost inventory during a drop with 30% abandonment? What about 5 minutes, or 20?

## T3. Signed QR (JWT) instead of an opaque random code
`qr.ts:10-24` signs `{tid, eid, code}`, HS256, no expiry. Check-in still loads the ticket and compares `ticketCode` (`checkin.service.ts:11-22`).
What does the signature add if the server checks the DB anyway? What does it enable (offline) and what does HS256 prevent (offline, safely)?

## T4. BullMQ repeatable jobs for expiry vs a database sweeper
`expire-pending-orders.ts:10-27`: a repeatable every 60 s, the queue in Redis, the state in Postgres. What does the queue add here, and what new failure modes
(incident 002) does it bring?

## T5. Server-rendered event pages with `revalidate: 10` and demo fallbacks
`apps/web/src/app/events/[slug]/page.tsx:46-68`. What does ISR buy on drop day? Why is the fallback to `demoAvailability` a product risk and not a resilience feature?
