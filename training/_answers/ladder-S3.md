# SEALED: S3 timeout budget, bulkheads and degradation

**Retries multiply.** Today, one checkout click can mean the browser (fetch doesn't retry POSTs, but users re-click: ×2) × edge/LB retries on
502/504 (some LBs retry idempotent requests only, verify yours) × the Stripe SDK (`maxNetworkRetries` 1 → ×2, each up to an **80 s** timeout). So one user
action can hold resources for ~160 s and produce 4 Stripe calls. Rule: **exactly one layer retries** (usually the outermost that knows the operation
is idempotent), and every inner layer has a timeout that fits inside its parent's.

## Budget table (reference, edge timeout 10 s)
| route | Fastify handler budget | pool wait | DB work | Redis | Stripe | on budget exceeded |
|---|---|---|---|---|---|---|
| GET events/availability | 1 s | 200 ms | 300 ms | 50 ms (cache, optional) | – | serve stale / 503 |
| POST reserve | 3 s | 500 ms | 1 s | 50 ms (rate limit, fail open) | – | 503 + Retry-After |
| POST checkout | 8 s | 500 ms | 300 ms | – | 5 s timeout, 0 SDK retries (idempotency key lets the *client* retry safely) | 503 + "payments slow" |
| POST webhook | 5 s | 1 s | 2 s | enqueue 100 ms | – | 500 → Stripe retries (that's fine, it's their retry) |
| POST checkin | 1.5 s | 200 ms (own pool) | 200 ms | – | – | the device queues offline (S2) |

**Bulkheads:** separate `PrismaClient`s: `checkin` (pool 3), `webhook` (pool 3), `default` (pool N−6). Plus an in-process concurrency limiter on checkout
(≤ 3 in Stripe per instance). Check-in and webhooks can never be starved by checkout (incident 003).

## Degradation matrix (key cells)
- Redis **slow**: cache reads use a 50 ms timeout, and a miss goes to origin. Rate limits fail open. The waiting room fails closed (M3). Queue producers get a 100 ms timeout,
  and on failure webhooks still commit the order and a DB sweeper picks up missing async work.
- Redis **evicting**: the queue instance must never evict (`noeviction`, so writes *fail loudly* with OOM instead of losing state). The cache instance evicts by design.
- Redis **down**: same as slow, plus an alert. BullMQ workers pause. The heartbeat alert fires in 3 min (incident 002).
- Stripe **slow/erroring**: a breaker opens after 5 failures or timeouts in 30 s, and checkout returns 503 "payments are slow; your tickets are held until HH:MM". **Product decision:**
  extend `expiresAt` for orders whose checkout failed while the breaker was open (who approves: the product owner; the risk: inventory held longer during a drop).
- Webhook delays: orders stay PENDING past `expiresAt`. The sweeper must **not** expire an order that has a `stripePaymentIntentId` in `processing`/`succeeded`, so check Stripe
  or add a grace window. This is a race the current code doesn't handle.

## Reference implementation (checkout)
`new Stripe(key, { timeout: 5000, maxNetworkRetries: 0 })`; an `opossum`-style breaker around `paymentIntents.create`; `idempotencyKey: order:<id>:pi`;
no transaction held across the call (incident 003); a `pLimit(3)` gate; P2024/breaker-open/timeout → `AppError(503, 'PAYMENTS_DEGRADED')` with `Retry-After: 5`.
Test with `drop-sim.mts checkout --stripe-ms 8000`: every checkout fails in ≤ 5.5 s with 503, and the unrelated reads' p95 stays < 200 ms.

Rubric: the retry multiplication counted, one retrying layer, a budget table where the children fit the parent, bulkheads with sizes, a degradation matrix with product sign-off, and the paid-but-expired race spotted (strong signal).
