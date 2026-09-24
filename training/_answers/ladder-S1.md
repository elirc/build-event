# SEALED: S1 ticket drop design (reference outline + rubric)

## What saturates first (evidence, not intuition)
1. **The tier row + pool**, via the reserve transaction. On `main`, 40 concurrent buyers already give 88% 500s (M1). Even fixed, this laptop sustains ~10 to 12 reservations/s per process.
2. **API CPU from bcrypt** if logins happen at T0 (1.3 s/compare here, ~0.25 s on a server core, so about 4 logins/s/core).
3. **Redis memory**, if the cache and the queues share an evicting instance (incident 002).
4. **The pool, via Stripe latency**, if anyone holds transactions across Stripe (incident 003).

## Reference design
- **Pre-T0:** a CDN-served waiting page (static). Users log in *before* T0 (sessions last hours). At T0, the queue position is assigned **randomly** among everyone
  present at open, then FIFO for later arrivals. That's fairness against refresh-spam and bots with fast clients. Bots are mitigated with a PoW/CAPTCHA at queue join and
  per-account + per-payment-method purchase caps.
- **Admission:** a signed token per user+event, with the admitted rate set to ~70% of the *measured* reserve capacity (e.g. 60/s if the measured knee is 85/s across
  the fleet). Admitted-set expiry reclaims abandoned slots (M3).
- **Inventory:** keep counters in Postgres with the single-statement conditional decrement (M1). Why not Redis `DECRBY`: it adds a second source of truth and needs
  reconciliation on crash (Redis says held, Postgres has no order), and the waiting room already caps the arrival rate at the tier row to what Postgres handles. When to revisit:
  if the measured row throughput is < the required admitted rate even after shortening the transaction. Then shard inventory into N sub-counters (rows) per tier,
  or move holds to Redis with a Postgres ledger + a sweeper.
- **Holds:** 10 min, released by the M2 DB sweeper (≤ 2 min lag). Show the countdown from `order.expiresAt`.
- **Async:** webhooks do the minimum in a short transaction. QR is rendered on read (incident 005), and email goes to a worker with sized concurrency.
- **Capacity (example numbers, to be re-measured):** browse at the origin is small because of the CDN. Reserve is bounded by admission at 60/s. With 150 ms p95 per reservation after
  the fix, in-flight = 60 × 0.15 = 9, so 3 API instances × pool 10 (reads get the headroom) behind PgBouncer. Postgres `max_connections` 100 holds that with room.
  Redis: a queue instance with `noeviction` (≤ 100 MB with retention settings) and a cache/limits instance with LRU (1 GB). Workers: 2 × concurrency 8.
- **Degradation matrix (excerpt)**
  | dependency | slow | down |
  |---|---|---|
  | Postgres | admission rate auto-lowered (feedback from reserve p95), 503 + Retry-After | waiting room holds everyone, status page |
  | Redis (cache/limits) | skip the cache (short timeouts), limits fail open | same, and the origin is protected by the CDN + admission |
  | Redis (queue) | async work delayed, alert on oldest-job age | webhooks still commit orders; QR on read is unaffected |
  | Stripe | breaker at 5 s; the hold timer is extended for affected orders (product decision) | checkout paused with a clear message, holds extended, reopen when healthy |
- **Rollout:** 3 rehearsals (k6 at 1×, 2× and 3× the expected admitted rate), kill switches (admission rate, sales pause per tier, checkout pause), and
  go/no-go at 09:30 (all SLO dashboards green, the heartbeat alive, Redis policies verified, the Stripe breaker closed).
- **Not doing:** multi-region, a queue product, microservices, Redis-primary inventory. Each has a "revisit when" trigger.

## Rubric (score each 0-2)
Load model from stated assumptions · capacity arithmetic (Little's law, pool budget) · evidence from their own measurements · an inventory decision with a real
alternative and a revisit trigger · a degradation matrix that includes *product* decisions (hold extension) · fairness and bots · a rehearsal plan and kill switches · explicit non-goals.
14+/16 is senior-level. Below 8 means the doc is a list of technologies, not a plan.
