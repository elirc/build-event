# 03 Systematic Debugging

Use this method:

1. Reproduce.
2. Narrow the layer.
3. Form a hypothesis.
4. Test cheaply.
5. Fix root cause.
6. Add regression coverage.

## Scenario: Event List Shows Demo Data

**Reproduction:** Start web without API or with wrong `NEXT_PUBLIC_API_URL`.
**First question:** Is the bug in web fetching or API route?
**Narrowing path:**

1. Check `apps/web/src/app/page.tsx:23-33`.
2. If catch path runs, inspect env and network.
3. If API returns 200, inspect `normalizeEvent` at `apps/web/src/app/page.tsx:91-108`.

**Useful probes:** browser network panel, server console, `Invoke-WebRequest`.
**Likely root causes:** API down, env missing, route error, schema drift.
**Regression test:** route contract test or component test with mocked fetch failure.
**Senior lesson:** demo fallbacks should be explicit in non-demo environments.

## Scenario: Oversold Ticket Tier

**Reproduction:** Simulate two reservations against low-capacity tier.
**First question:** Did optimistic lock fail or was completion double-counted?
**Narrowing path:**

1. Inspect tier counters before/after reservation.
2. Check `apps/api/src/services/reservation.service.ts:88-96`.
3. Check completion counter movement in `apps/api/src/services/order.service.ts:65-73`.
4. Check release logic in `apps/api/src/services/reservation.service.ts:140-150`.

**Useful probes:** SQL logs, Prisma query logs, integration test with parallel promises.
**Likely root causes:** missing retry handling, order completion duplicate, release after completion.
**Regression test:** concurrent reservation test.
**Senior lesson:** inventory invariants need tests, not just confidence.

## Scenario: Stripe Webhook Returns Invalid Signature

**Reproduction:** Send Stripe webhook through CLI or test harness.
**First question:** Is raw body preserved?
**Narrowing path:**

1. Inspect `apps/api/src/routes/webhook.routes.ts:10-27`.
2. Verify Fastify content type parser behavior.
3. Compare raw bytes vs `JSON.stringify(request.body)`.

**Useful probes:** Stripe CLI, request logs, minimal app inject test with raw payload.
**Likely root causes:** parsed JSON body, wrong webhook secret, missing signature header.
**Regression test:** webhook signature verification test with known Stripe sample.
**Senior lesson:** security protocols often depend on exact bytes.

## Scenario: Staff Cannot Scan

**Reproduction:** Staff token POSTs QR to `/events/:eventId/checkin`.
**First question:** Auth failure or permission failure?
**Narrowing path:**

1. Check `Authorization` header.
2. Check `authenticate` at `apps/api/src/middleware/auth.ts:4-15`.
3. Check event access at `apps/api/src/middleware/auth.ts:25-48`.
4. Check seeded membership in `apps/api/prisma/seed.ts:62-71`.

**Useful probes:** route status code, decoded token role, database team row.
**Likely root causes:** wrong event id, missing team membership, no bearer token.
**Regression test:** check-in route auth tests for organizer, staff, stranger.
**Senior lesson:** distinguish authentication from authorization in bug reports.

## Scenario: Seat Remains Held Forever

**Reproduction:** Hold seat, wait past hold timeout.
**First question:** Is worker running or service query wrong?
**Narrowing path:**

1. Inspect hold timestamp in DB.
2. Check worker module `apps/api/src/jobs/release-seat-holds.ts:9-23`.
3. Verify worker process is started in local/dev/prod.
4. Call update query manually in test.

**Useful probes:** Redis/BullMQ dashboard, worker logs, DB query.
**Likely root causes:** worker not started, repeat job not registered, clock mismatch.
**Regression test:** service-level expiry update test and worker smoke test.
**Senior lesson:** background jobs need deployment and observability, not just code.

## Drill

Pick one scenario and write a bug report with reproduction, expected, actual, likely layer, and first probe.
