# SEALED: technical question reference answers

1. 201 → go to checkout with `order.expiresAt`. 409 SOLD_OUT → stop, offer the waitlist, no retry. 409 EXISTING_CHECKOUT → redirect to the existing pending order.
   429 → back off per `Retry-After`. 503 → retry with backoff + jitter per `Retry-After`. Only 429 and 503 carry `Retry-After`.
2. Clients and monitors treat it as success. `api-client.ts:51-53` only works by accident (no `accessToken`). Return 401 `{ code: 'NO_REFRESH_TOKEN' }`.
3. A cached `200 []` looks like "no tiers" instead of "no event". With a CDN it can pin an empty page for a just-published event, and nobody can tell a typo from a sell-out. Return a 404 with `no-store`.
4. At Serializable, Postgres aborts the second updater of the tier row (`could not serialize access due to concurrent update`) *before* the version check can take the
   optimistic path, and the retry loop only catches `OptimisticLockError`, so it's a 500. Either design alone works (READ COMMITTED + version → retry; Serializable → retry P2034).
   The combination gets the costs of both and the retry of neither. Measured: 35/40 as 500s.
5. (a) Duplicates: two concurrent transactions count the same N → unique violation. (b) Cost and coupling: a full-table count per reservation, and under Serializable a
   predicate read over all orders, so reservations for unrelated events conflict. Use a sequence.
6. Each poll takes a row lock on the inventory row. Reads that were parallel MVCC reads now serialize on one lock, and they also contend with reservations. Measured
   972 → 334 req/s, p50 47 → 167 ms. Plus MVCC churn (10k updates in 12 s).
7. `WITH claimed AS (UPDATE "Order" … WHERE id IN (SELECT id … WHERE status='PENDING' AND "expiresAt" < now() LIMIT 500 FOR UPDATE SKIP LOCKED) RETURNING id) UPDATE "TicketTier" … FROM (aggregate)`.
   **`FOR UPDATE SKIP LOCKED`** lets the replicas split the work.
8. All queue state lives in Redis keys. Under LRU the least-recently-touched keys go first, which means the repeatable job's metadata and its next delayed job (touched once per
   interval). A repeatable job reschedules only when processed, so once it's evicted nothing runs, nothing fails, and nothing logs. BullMQ warns at boot. Measured: gone after ~1k cache writes.
9. Every process that imports the module runs a worker (API replicas compete with dedicated workers, CPU-heavy jobs block request handling), and there's no
   graceful shutdown, so a deploy mid-job leaves stalled jobs. Also it's impossible to import the module in a test without Redis.
10. Depth alone says nothing about users. **The age of the oldest waiting job** (or the time-to-QR SLI) is the user-facing signal. 4,000 jobs draining at 500/s is fine. 40 draining at 0/s isn't.
11. PR #64 held an interactive transaction (a pool connection) across the Stripe call. 5 connections (`cpus*2+1` on 2 vCPU) × 1.5 s means everything, check-in included,
    waits `pool_timeout` 10 s → P2024. It's one shared pool with no bulkhead.
12. 80 s timeout, 1 network retry (`stripe.core.js:17,79`). One click can hold a request for ~160 s, far beyond a 10 s edge budget. Set `timeout: 5000` and let one layer retry.
13. Readiness (bounded, ideally via its own tiny client). If liveness checks the DB, a dependency blip restarts every healthy pod at once.
14. Fail open: per-user rate limiting on reserve (the admission token already bounds the flow; blocking everyone is worse). Fail closed: waiting-room admission
    (admitting everyone moves the full spike onto the tier row). Caching fails *through* to the origin, protected by the CDN.
15. Real users arrive regardless of your latency. Closed-model (fixed VU) tests slow their own sending when the server slows, which hides the queue growth.
    That's coordinated omission: the samples you *should* have taken during the stall are missing.
16. In-flight = 60/s × 0.15 s = 9, so a pool ≥ 9 for reserve, plus headroom for reads and other routes per instance. Σ(instances × pool) + workers' clients (each job module
    has its own) + admin headroom ≤ `max_connections`, or put PgBouncer in front.
17. bcryptjs at cost 12: measured 1.3 s per compare here, and 8 concurrent took 9 s. The test would measure login CPU, not reservations. Real users log in before T0.
18. HS256 verification needs the signing secret, so any phone holding it can mint tickets. Use ES256 with the public key on devices, plus a `kid` for rotation.
19. State updates are async, so two clicks can both run the handler before re-render disables the button. Add a ref guard (`if (inFlight.current) return; inFlight.current = true`)
    set synchronously, and keep `disabled` for the UI.
20. `reserve.concurrency.int.test.ts` → "50 concurrent reservations for capacity 20": (1) exactly 20 fulfilled, (2) zero rejections other than `AppError 409` (so no 500/P2034/P2028),
    (3) `reservedCount === Σ pending order qty === 20`. Optionally (4) finishes within N seconds, which is what catches the retry storm's latency.
