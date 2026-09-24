# J1 (junior): make the availability endpoint an honest, cacheable contract

**Context.** `GET /api/v1/events/:eventId/availability` (`apps/api/src/routes/event.routes.ts:25-28` → `event.service.ts:62-96`) is read by the
event page's server component (`apps/web/src/app/events/[slug]/page.tsx:58-68`, `revalidate: 10`), and it will be polled directly by the client
countdown widget and the mobile app on drop day. For an unknown or unpublished event it returns `200 []`. It sends no caching headers, so every call goes to Postgres.

**Ticket (from the PM).**
> Availability should 404 for events that don't exist or aren't published, and it should be safe for our CDN to cache for a couple of seconds.
> Also, `maxPerOrder` sometimes shows 0 on sold-out tiers. The front end then renders a select with only "0". That's fine, but please make sure it's documented.

**Constraints**
- No schema change. Keep the response shape backward compatible (the `TicketAvailability` type in `packages/shared/src/types/ticket.ts`).
- The CDN may cache for at most 2 s. Buyers must never see "Available" for more than about 2 s after a sell-out.

**Definition of done**
- 404 `{ error, code: 'EVENT_NOT_FOUND' }` for a missing, `DRAFT` or `CANCELLED` event (one query, not two).
- `Cache-Control: public, max-age=1, s-maxage=2, stale-while-revalidate=5` on 200 responses only. **No** caching on 404.
- Unit test for the `statusLabel` / `isPurchasable` mapping (pull it into a pure function first).
- Integration test with `buildApp()` + `app.inject()` against a real Postgres (the CI service in `.github/workflows/ci.yml` already exists).

**Explain before touching (write these down first)**
1. Which files change? Which *don't*, even though they look related?
2. `getAvailability` currently runs one query. How will you check the event status without adding a second round trip on every poll?
3. What does `s-maxage=2` buy at 17k polls/s if 90% of them hit the CDN? Put a number on it.
4. What could go wrong if you also cached the 404 (e.g. an event published at 09:59:59)?
5. Which test proves the header is present, and which proves the 404? What does each need (DB, Redis, Stripe)?
6. Check the PM's suggested header against the 2 s constraint, one directive at a time. Does it comply?

<details><summary>Hints</summary>

- `prisma.ticketTier.findMany({ where: { eventId, isActive: true, event: { status: 'PUBLISHED' } } })` returns `[]` for both "no tiers" and "no event". Is that enough?
- `buildApp()` registers the Redis and Stripe plugins. Check which of them connect eagerly and whether a test can run without them.
- `reply.header()` in Fastify, and `onSend` if you want it route-wide.
</details>

Answer: `training/_answers/ladder-J1.md`
