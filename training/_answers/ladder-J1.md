# SEALED: J1 availability contract

## Reference analysis (compare with your "explain before touching")
1. **Changes:** `apps/api/src/services/event.service.ts` (query + a pure mapper), `apps/api/src/routes/event.routes.ts` (404 + header),
   and new tests `apps/api/tests/availability.test.ts` (unit) and `apps/api/tests/availability.int.test.ts` (inject). **No change:**
   `packages/shared/src/types/ticket.ts` (the shape stays), and the web page (it already treats non-200 as an error, though it then falls back to demo data; that's review #17).
2. **One query:** `prisma.event.findFirst({ where: { id: eventId, status: 'PUBLISHED' }, select: { id: true, ticketTiers: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } } })`.
   `null` → 404. An event with zero tiers → 200 `[]`. That distinguishes "no event" from "no tiers" in one round trip (Prisma issues 2 SQL statements for the
   relation, but it's one call and one logical read; say so honestly if you measured it).
3. **CDN math:** 17k polls/s × 90% hit ratio → 1.7k/s reach the origin. With `s-maxage=2`, the origin load per event is bounded by *edge PoPs × 0.5/s*
   regardless of users (tens per second), so the hit ratio is usually well above 90% for one hot event. That's the point: the cost becomes independent of audience size.
4. **Caching 404:** an event published at 09:59:59 stays "not found" at the edge until the TTL expires. With a long TTL, launch-time buyers get 404s.
   Always `Cache-Control: no-store` (or a very short TTL) on 404.
5. **Tests:** the mapper unit test needs nothing. The inject test needs Postgres. Check whether `buildApp()` needs Redis: `plugins/redis.ts` creates an
   ioredis client that starts connecting immediately but doesn't block `buildApp()`. Without Redis it keeps reconnecting and emits `error` events (noise),
   and since no route awaits Redis on `main`, the tests still pass. `app.close()` disconnects it. Stripe's constructor makes no network call.
6. **The PM's header violates the constraint.** `stale-while-revalidate=5` lets the CDN serve a stale "Available" for up to 2 + 5 = 7 s.
   Use `public, max-age=1, s-maxage=2` (no SWR), or keep SWR ≤ 0 on this route. Catching this is the senior-in-training moment of a junior ticket.

## Sketch
```ts
export function toAvailability(tier: TicketTier, now: Date): TicketAvailability { /* the existing map body, unchanged */ }

fastify.get('/events/:eventId/availability', async (request, reply) => {
  const { eventId } = request.params as { eventId: string };
  const tiers = await eventService.getAvailability(eventId);      // returns null when the event is not PUBLISHED
  if (!tiers) { reply.header('Cache-Control', 'no-store'); throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND'); }
  reply.header('Cache-Control', 'public, max-age=1, s-maxage=2');
  return tiers;
});
```
The "`maxPerOrder` 0 on sold out" item: document it in the shared type's JSDoc (`maxPerOrder` is `min(tier.maxPerOrder, available)`, so 0 when sold out) and add a unit test that pins it.

## Rubric
- Pass: 404 + header + both tests, and the SWR conflict noticed.
- Strong: measured the query count (Prisma `log: ['query']`), and explained the CDN math with the hit-ratio reasoning.
- Miss: caching 404s, or two DB calls per poll.
