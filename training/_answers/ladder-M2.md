# SEALED: M2 expiry workers and back-pressure

1. **Required rate:** 2,400 holds expiring within the same ~10-min window, each back on sale ≤ 2 min after `expiresAt`. Worst case, they're bunched
   (everyone reserved at 10:00:0x, so everything expires at 10:10:0x). That means 2,400 releases in ≤ 120 s ≈ **20 orders/s sustained, with bursts higher**.
   Current: `take: 100` per 60 s = **1.7/s**, so the last hold returns about 24 min late. And on `main` it's **0/s**, because nothing starts the worker.
2. **A repeatable job every 60 s** adds up to 60 s of detection latency before any work happens, and its batch size caps throughput. Better options: a
   **DB sweeper** every 5 to 10 s that loops batches until none remain (the queue is only the clock; Postgres is the source of truth), or a delayed job per order
   at reserve time (`delay = expiresAt - now`, `jobId = expire:<orderId>`), which is precise but adds one Redis job per hold and still needs a sweeper as a
   safety net if Redis loses the job (incident 002). Reference: the sweeper, plus an optional per-order delayed job.
3. **Killed mid-job:** BullMQ marks the job *stalled* after `lockDuration` (30 s default) and retries it. That's safe only if the job is idempotent: the claim
   `UPDATE "Order" SET status='EXPIRED' … WHERE status='PENDING' … RETURNING` makes a second run a no-op for already-claimed orders. Put the claim and the
   tier decrement **in the same transaction**, so a crash between them can't happen.
4. **Silent failure:** eviction of the repeatable job (incident 002), a worker process that isn't running, or a Redis connection stuck on
   `maxRetriesPerRequest: null`. Detect it with a heartbeat (`last_success` older than 3× the interval) plus the business invariant (`PENDING` orders past
   `expiresAt` + 2 min > 0).
5. **Aggregated decrements:** 500 orders across 3 tiers become 3 row updates instead of 500. Each tier-row update takes the same row lock that live
   reservations need (incident 004's hot row). Fewer, shorter lock holds mean less latency for buyers during the sale.

Reference SQL (one batch):
```sql
WITH claimed AS (
  UPDATE "Order" o SET status = 'EXPIRED', "expiresAt" = NULL, "updatedAt" = now()
   WHERE o.id IN (SELECT id FROM "Order" WHERE status = 'PENDING' AND "expiresAt" < now()
                  ORDER BY "expiresAt" LIMIT 500 FOR UPDATE SKIP LOCKED)
  RETURNING o.id),
qty AS (
  SELECT i."ticketTierId", sum(i.quantity) AS q FROM "OrderItem" i JOIN claimed c ON c.id = i."orderId" GROUP BY 1)
UPDATE "TicketTier" t SET "reservedCount" = t."reservedCount" - qty.q, version = version + 1
  FROM qty WHERE t.id = qty."ticketTierId";
```
Loop until 0 rows are claimed, with a small sleep between batches during a live sale. Also note: `release-seat-holds.ts` and the Stripe
`payment_intent.canceled` path release via `releaseReservation`, and that path has the double-decrement race (review #15). Route all releases through the same claim.

**Redis policy:** the queue instance needs `noeviction`. Cache and rate limits go on a separate instance with LRU. Document it in `docker-compose.yml` as two services.

Rubric: pass = a worker entrypoint + graceful shutdown + a batched idempotent release + the concurrency test. Strong = rate arithmetic, heartbeat + invariant alert, aggregated decrements, one release path for all callers.
