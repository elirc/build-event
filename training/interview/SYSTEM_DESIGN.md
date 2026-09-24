# System design prompt: take buildevent to 50× (and beyond)

**Prompt (interviewer reads aloud):** "You built a ticketing platform: Next.js, Fastify, Prisma/Postgres, Redis/BullMQ, Stripe, signed QR check-in.
Today it handles a 2,000-seat conference. Next season you have: (1) a stadium tour, 60,000 seats per show, 500,000 people in the queue at T0;
(2) 40 enterprise organizers who want their own branding, data isolation and SSO for staff; (3) shows in the US and the EU. Walk me through what changes, in order."

**Expected skeleton:** load model → admission (waiting room at the CDN edge) → inventory design at 60k *reserved seats* (seats as rows: claim with `SKIP LOCKED` or
seat-block leasing) → hold expiry at scale → payments (idempotency, degradation) → fulfilment (render on read) → check-in (offline, 60k in 90 min, ~100 doors) →
tenancy → multi-region → observability and rehearsal.

## Pressure points (interviewer: use these one at a time and don't accept vague answers)
1. "500k people press 'join queue' within 3 seconds. What serves that request? What does your origin see?" (Expect: a static edge page plus an edge-signed queue token. The origin sees the *admitted* rate only.)
2. "Seats, not GA. Two people click seat A-12 at once. Your current `holdSeats` (`seating.service.ts`) does what?" (Expect: `updateMany … status='AVAILABLE'` is atomic per row,
   but partial success releases *all* holds including ones taken before, and seats never link to orders. Walk through the fix.)
3. "Your hold release is 2 minutes late for 18,000 abandoned seats in a stadium show. What does that cost, and what do you change?"
4. "Stripe EU is degraded, US is fine. What does a buyer in Paris see?"
5. "Enterprise tenant A demands their data never leaves the EU and that they can export all of it. Where in *this* schema does tenancy go?" (`Event.organizerId` is the only tenant key today.)
6. "Multi-region: where does the inventory for one show live? Can two regions sell the same seat?" (Expect: single-homed inventory per show, and routing by show. No active-active for one seat map.)
7. "At 60k attendees, how many door devices, and what's in their manifest? How big is it?" (Link S2 arithmetic.)
8. "What's the first thing that breaks at 50× that you *measured*, not guessed?"

**Scoring:** 1 point per pressure point answered with a mechanism + a number; −1 for any "we'd just use Kafka/Kubernetes" without saying what it solves here.
