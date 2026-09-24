# SEALED: reference review of `main` (645435c) through a drop-day lens

Evidence cites committed code (`git show HEAD:<path>`). "Measured" means it was run on this laptop on 2026-09-24 with `training/tools/drop-sim.mts`
or a sealed tool against a scratch Postgres 18 / Redis 7. [AI-smell] marks a typical old-AI-generated smell.

## CRITICAL: tickets can't be sold, or are sold wrongly
1. **Concurrent reservations fail with HTTP 500 while stock remains.** [correctness, capacity] `reservation.service.ts:52-131` runs the
   version-checked `updateMany` at `Serializable` (`:131`). Postgres aborts concurrent updaters of the tier row (`could not serialize access due to
   concurrent update`, P2034) instead of letting the optimistic path (`OptimisticLockError`, `:96`) run. The retry loop catches only
   `OptimisticLockError` (`:36`), so the rest reach `error-handler.ts:23` as 500. **Measured:** 40 simultaneous buyers → 5 ok / 35 × 500 with 145/150
   tickets left. At 200 buyers → 3 ok. The README "Concurrency Strategy" section describes a mechanism that never gets to run. [AI-smell] (docs describe intent, not behaviour)
2. **Expiry and seat-hold workers are never started.** [claimed but not true] `jobs/expire-pending-orders.ts` and `jobs/release-seat-holds.ts`
   are not imported anywhere (`git grep "jobs/" HEAD -- apps` returns nothing). There's no worker entrypoint and no script. README: *"expiry jobs release
   old pending orders"*. Every abandoned checkout holds inventory **forever**. On drop day the event "sells out" at the moment of peak abandonment. [AI-smell]
3. **Stripe webhook signature can't verify real payloads.** [fake integration] `webhook.routes.ts:16-19` re-serializes the parsed JSON body
   (`JSON.stringify(request.body)`). Stripe signs the **raw bytes**, and no raw-body parser is registered in `server.ts`. Real Stripe events → 400 → no order
   ever completes → every paid order stays `PENDING`. [AI-smell]
4. **Redis eviction policy is incompatible with BullMQ.** [data integrity, operability] `docker-compose.yml:23` sets `allkeys-lru`. BullMQ needs
   `noeviction` and warns at boot. Once anything fills Redis, queue state is evicted silently. **Measured** in incident 002: the expiry repeatable job was gone after about 1k cache writes.

## HIGH: outage or large degradation under load
5. **Order numbers from `count(*)`** [correctness, contention] `order-number.ts:6`: two concurrent transactions compute the same number → unique violation
   (P2002 → 500). Inside `Serializable` it's also a predicate read over the whole `Order` table, which couples reservations across all events.
6. **No timeouts on Stripe calls in the request path.** [timeouts] `plugins/stripe.ts:6-8` uses the SDK defaults: 80 s timeout, 1 network retry
   (`node_modules/stripe/cjs/stripe.core.js:17,79`). `order.service.ts:30,34` awaits them inline. A slow Stripe holds request slots for up to about 160 s.
7. **Implicit, tiny, shared connection pool.** [capacity] `plugins/database.ts:5`: `new PrismaClient()` with no `connection_limit`
   (→ `cpus*2+1`, i.e. 5 on 2 vCPU) and no `pool_timeout` tuning. Check-in, webhooks, browsing and checkout all share it, with no bulkhead. Each job module
   creates **another** client (`expire-pending-orders.ts:6`, `release-seat-holds.ts:5`), so the per-process connection budget is undocumented.
8. **Rate limiter is per-IP, in-memory and global.** [capacity, availability] `server.ts:35`: 100 req/min per IP, stored per instance (N replicas
   = N× the limit), applied to **every** route, including `/webhooks/stripe` (Stripe sends from a small set of IPs) and `/checkin` (all door
   scanners behind one venue NAT share one IP). An availability poller every 3 s uses 20 of your 100/min. **Measured:** the lab harness itself was throttled to 100 × 200.
9. **Login is CPU-bound and unprotected against the T0 stampede.** [capacity] `utils/password.ts:3`: bcryptjs (pure JS) at cost 12.
   **Measured:** 1.3 s per compare on this laptop, and 8 concurrent compares took 9 s. 50k people logging in at 10:00 saturates the API CPU before anyone reserves.
   Needs sessions that are established early, a waiting room in front, and/or native `bcrypt`/`argon2` in a worker pool.
10. **Webhook transactions time out when many webhooks arrive together.** [failure handling] `order.service.ts:52-92`: the interactive transaction
    (default 5 s timeout) runs on the same event loop as `Promise.all(... generateAndStore)` (CPU-bound `QRCode.toDataURL`). **Measured:** 100 concurrent
    `completeOrder` → P2028 "Transaction already closed … 7583 ms passed". Webhook 500 → Stripe retries → more load.
11. **Availability is uncached and polled.** [capacity] `event.routes.ts:25-28` → `event.service.ts:62-96` runs a DB query per poll with no `Cache-Control`.
    `findBySlug` adds a `COUNT` of completed orders per page view (`event.repository.ts:40`). Today the web page reads it server-side with `revalidate: 10`
    (`apps/web/src/app/events/[slug]/page.tsx:58-68`), but any direct client or mobile polling (50k pages × 1 poll / 3 s ≈ 17k queries/s) goes straight to Postgres.
12. **Expiry throughput is capped even once it's started.** [back-pressure] `expire-pending-orders.ts:17-24`: `take: 100` every 60 s, released one order
    at a time. That's at most 100 releases/min. 5,000 abandoned holds after a drop take 50 minutes to return to sale.
13. **Redis client with `maxRetriesPerRequest: null` and no timeouts.** [graceful degradation] `plugins/redis.ts:6-8`: the first feature that uses
    `fastify.redis` in a request (a cache, the rate-limit store) will **hang requests indefinitely** while Redis is down, instead of failing fast and degrading.

## MEDIUM
14. **Seat holds are disconnected from orders.** [correctness] `seating.service.ts:23-47` holds seats, but reservations never reference seats, seats are never set to `SOLD`,
    and `Ticket.seatId` is never written. Reserved seating is presented as a feature (README) but doesn't exist end to end. [AI-smell]
15. **Double release can drive `reservedCount` negative.** [data integrity] `reservation.service.ts:135-151` reads `status` and then decrements at READ COMMITTED,
    so two concurrent releases (the user's `/release` + the expiry job + a `payment_intent.canceled` webhook) both decrement. (Saturated skill: link curriculum 03, no new exercise.)
16. **Checkout page is a stub.** [claimed but not true] `apps/web/src/app/events/[slug]/checkout/page.tsx:11` never sets `clientSecret`. The countdown is
    10 min from page load, not `order.expiresAt` (`:12`). `TicketSelector.tsx:51-58`: the Reserve button has no handler. [AI-smell]
17. **My Tickets silently shows demo data.** [fake integration] `apps/web/src/app/my-tickets/page.tsx:23-40` fetches without auth. It always gets 401,
    then falls back to a hardcoded demo ticket, so the page "works" in every demo. The event page does the same with availability
    (`events/[slug]/page.tsx:66-68` returns `demoAvailability` on **any** error). During an API outage on drop day, buyers see made-up "Available" tiers. [AI-smell]
18. **Scanner has no offline mode, timeout or queue.** [availability] `apps/web/src/app/scan/[eventId]/page.tsx:50-66`: every scan needs a live round trip,
    `fetch` has no timeout, and any failure shows "Network error". There's a fixed 2.5 s pause per scan, so roughly 20 scans/min per device at best. Doors with flaky Wi-Fi stop.
19. **Error log level for expected outcomes.** [operability] `error-handler.ts:6` logs every `AppError` at `error`, including 409 `SOLD_OUT` and 401s.
    On drop day that's tens of thousands of "errors" per minute, which drowns real alerts and inflates log costs (curriculum 09).
20. **No health or readiness endpoints, no graceful shutdown.** [deployment] Nothing for a load balancer to probe. Workers (once started) have no `close()` on SIGTERM,
    so a rolling deploy mid-drop kills in-flight jobs (they stall and are retried after `lockDuration`).
21. **`/auth/refresh` returns 200 with an error body.** [API design] `auth.routes.ts:33`: a missing cookie → `{ error }` with status 200. `api-client.ts:51-53` then treats it as
    "not refreshed" only because `accessToken` is absent. A classic junior status-code bug.

## LOW
22. **Tests prove almost nothing.** [tests] The only API test checks a Zod schema (`apps/api/tests/auth-schemas.test.ts`). `web`, `shared` and `ticket-renderer`
    `test` scripts are `echo` (e.g. `apps/web/package.json:12`), so CI's `npm run test` is green by construction. There are no concurrency, load or integration tests. [AI-smell]
23. **Hardcoded secret fallbacks in every environment.** [security] `config.ts:10-14` defaults JWT, refresh and ticket-signing secrets for *production* too.
    A missing env var silently means publicly known secrets, so anyone can mint valid QR tickets. (Report location only. [AI-smell])
24. **QR tokens can't be verified offline safely.** [design] `packages/ticket-renderer/src/qr.ts:20-23` signs with HS256 and a shared secret, with no `kid`
    and no expiry. Offline scanning would require shipping the signing secret to every door phone, which lets anyone holding a phone forge tickets. It needs an asymmetric
    key (ES256: devices hold only the public key) plus key rotation (ladder S2).
25. **`fastify-plugin` is undeclared.** [build] `plugins/*.ts` import `fastify-plugin`, but `apps/api/package.json` doesn't list it. It resolves only by hoisting.

## Old-AI-generated smells, summarized
README claims (optimistic locking works, expiry jobs run), job files nobody starts, a webhook that can't verify real signatures, stub checkout and demo-data
fallbacks that make demos look complete, `echo` test scripts, and default secrets. The code *reads* like a production ticketing system. Under load it's a prototype.

## What a strong review looks like
It finds #1, #2 and #3 (the three that mean no revenue on drop day), connects #6, #7 and #13 as "no timeouts, no bulkheads", and treats capacity (#8, #9, #11, #12) as
numbers per second rather than adjectives.
