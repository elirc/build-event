# SEALED: Incident 003, a slow Stripe call inside a DB transaction exhausts the pool

## Root cause
PR #64 wraps `stripe.paymentIntents.create` (and `retrieve`) **inside** `prisma.$transaction(…)` with `SELECT … FOR UPDATE`.
An interactive transaction pins one pool connection from `BEGIN` to `COMMIT`. The connection now sits **idle in transaction** for the whole
Stripe round trip: 1.5 s at p50 and 3 s+ at p99 during Stripe's degradation, plus the SDK's own retry (`maxNetworkRetries` default 1, timeout default
**80 s**, `node_modules/stripe/cjs/stripe.core.js:17,79`; `plugins/stripe.ts` sets neither).

The pool is tiny and **shared by every route**. `PrismaClient` is created with no `connection_limit` (`plugins/database.ts:5`,
`.env.example` has no pool params), so Prisma uses `num_physical_cpus * 2 + 1`. On a 2-vCPU container that's **5**, and
`pool_timeout` defaults to **10 s**. With 5 checkouts waiting on Stripe, all 5 connections are gone. Then:
- `GET /events`, `POST …/checkin`, and the Stripe webhook all wait up to 10 s for a connection → **P2024** → 500.
- Checkouts queue in `$transaction` for up to `maxWait` 10 s (the PR raised it from 2 s), so the queue grows instead of failing fast.
- Door scanners (a different event entirely) fail because they share the same pool. The failure crosses bulkhead lines that don't exist.

**Throughput arithmetic (Q2).** Under PR #64 the ceiling is `pool / stripe_latency` = 5 / 1.5 s ≈ **3.3 checkouts/s per instance**, and that assumes
nothing else needs the DB. On `main`, the connection is used only for the ~5 ms `findUnique` and `update` around the call, so the pool isn't the limit.
Stripe latency just makes checkouts slow, not everything.

**Webhooks (Q3).** Stripe retries failed or timed-out webhooks with exponential backoff for up to 3 days. The failures don't lose payments, but they
**add** load exactly while the pool is starved, and delayed `payment_intent.succeeded` events leave paid orders `PENDING` past `expiresAt`.
If the expiry job were running, it would release inventory for orders that are actually paid (a separate race worth a ticket).

## Lab evidence (run-verified 2026-09-24, `drop-sim.mts checkout`, pool 5, 20 unrelated readers)
```
Stripe 1.5 s, 20 checkouts:  main: reads p50 118 ms / p95 440 ms, 306 reads     PR #64: reads p50 289 ms / p95 6,266 ms, 66 reads
Stripe 3.0 s, 40 checkouts:  main: reads p95 96 ms, 1,075 reads, 40/40 checkouts  PR #64: reads p95 10,038 ms, 20/78 reads P2024, 20/40 checkouts P2024
```

## Diagnostic path
1. Errors on **every** route, but the DB is idle. That points at a client-side resource (pool) rather than the database. The P2024 message even prints `connection limit: 5`.
2. `pg_stat_activity`: connections `idle in transaction` with `xact_start` seconds old means someone holds transactions open while doing something else.
3. Correlate with the only thing that got slow, Stripe. `git log -S '$transaction' -- apps/api/src/services/order.service.ts` finds PR #64.

## Fix
- **Never hold a DB connection or transaction across a network call.** Go back to: read the order (no tx) → call Stripe → a conditional update:
  `UPDATE "Order" SET "stripePaymentIntentId" = $pi WHERE id = $id AND "stripePaymentIntentId" IS NULL`. If 0 rows, somebody else won, so retrieve theirs.
  Pass **`idempotencyKey: order:<id>:pi`** to Stripe so both racing requests get the *same* PaymentIntent (curriculum 02). That solves PR #64's
  double-intent goal with zero lock time.
- **Timeouts and budgets:** configure the Stripe client with `timeout: 5000–8000` and `maxNetworkRetries: 1` for the request path. Set Prisma
  `pool_timeout` low (2 to 3 s) on user-facing routes so they fail fast with 503 + `Retry-After` instead of hanging for 10 s.
- **Bulkheads:** give check-in and webhooks their own capacity. Options: a separate `PrismaClient` with its own small pool for `/checkin`
  and `/webhooks`, separate deployments (a scanner API and a webhook worker), or at minimum a concurrency limiter on `/orders/:id/checkout`
  (e.g. at most 3 in flight per instance, the rest get 503) so checkout can never take every connection.
- **Size the pool deliberately:** `connection_limit` in `DATABASE_URL`, and `instances × pool ≤ Postgres max_connections − headroom` (or put PgBouncer in front).
- **Degrade the checkout UX** when Stripe is slow: a circuit breaker on consecutive Stripe timeouts shows "payments are slow, your tickets are held
  until HH:MM" instead of a spinner, and extends `expiresAt` for orders caught in the outage.

## Regression tests
- A service test with a fake Stripe that sleeps 2 s: while 10 checkouts are in flight, `prisma.event.findMany` completes in under 200 ms
  (the lab harness is this test in script form).
- A lint/review rule: no `await stripe.` (or `fetch`) lexically inside `$transaction(async (tx) => …)`. A grep-based check in CI is enough.
- Idempotency: two concurrent checkouts for one order produce one PaymentIntent (fake Stripe honours `idempotencyKey`).

## Model postmortem (short)
**Impact:** 35 minutes of degraded service across all routes. Door check-in at an unrelated event failed, and the queue reached 40 minutes.
**Root cause:** a change held a DB transaction open across a Stripe API call. Stripe latency turned into pool starvation for every route that shares the 5-connection pool.
**Contributing:** implicit pool size, 80 s Stripe timeout, no per-route bulkheads, no fail-fast on pool wait.
**Action items:** revert to the conditional update + Stripe idempotency key, explicit timeouts, check-in and webhook bulkheads, pool sizing doc, and a CI grep rule.
