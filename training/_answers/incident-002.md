# SEALED: Incident 002, Redis eviction silently kills the expiry queue

## Root cause
1. **Latent since the first commit:** Redis runs with `--maxmemory 256mb --maxmemory-policy allkeys-lru` (`docker-compose.yml:23`). BullMQ keeps
   **all** queue state in Redis: the repeatable-job definition, the delayed job that fires next, job hashes, and markers. It requires
   `maxmemory-policy noeviction`. BullMQ even prints `IMPORTANT! Eviction policy is allkeys-lru. It should be "noeviction"` at boot
   (seen in the lab run). Nobody reads boot logs.
2. **Trigger, PR #57:** the read-through cache writes `SET key value` with **no TTL** (`event.routes.ts`, the `cached()` helper), keyed by the **raw
   `request.url`**, query string included. Per-recipient `utm_id` links make every email click a new key, so the key space is unbounded.
   Memory reaches `maxmemory`, and Redis starts evicting approximately-LRU keys **from the whole keyspace**.
3. BullMQ's `order-expiry` state is touched about once a minute, so it's "old" compared with the flood of fresh cache keys. It gets evicted.
   A repeatable job only schedules its next run **when the current one is processed**. Once the delayed job or the repeat metadata is gone, the chain
   ends. No error is raised, because there is no job left to fail.
4. The expiry worker never runs again. `PENDING` orders keep their `reservedCount` forever, `getAvailability` computes
   `totalCapacity - soldCount - reservedCount = 0`, and the tier shows **"Sold out"**.

**Why the restart helped for ~20 minutes:** `expire-pending-orders.ts:12` runs `await orderExpiryQueue.add('check-expired', {}, { repeat: … })`
at **module load**. A new process re-creates the repeatable job, which works until the cache pushes it out again.

## Lab reproduction (run-verified 2026-09-24)
`_answers/tools/inc002-redis-pressure.mts`, run in the incident worktree against Redis 7 with `--maxmemory 4mb --maxmemory-policy allkeys-lru`
(the compose policy with a smaller cap so it fills in seconds). It sends GET `/events?limit=20&utm_…&utm_id=<n>` through the real Fastify app.
```
[after boot]            used_memory=2.34M evicted_keys=0    cache:* keys=0   | order-expiry: repeatables=1 delayed=1 keys=8
[after 1000 requests]   used_memory=3.99M evicted_keys=881  cache:* keys=143 | order-expiry: repeatables=0 delayed=0 keys=1
[after 6000 requests]   used_memory=3.97M evicted_keys=5895 cache:* keys=149 | order-expiry: repeatables=0 delayed=0 keys=0
```
After about 1,000 unique URLs the repeatable job and its delayed job were gone. Side note: the first version of the harness only got 100 × 200 because the global
`@fastify/rate-limit` (100/min per IP, `server.ts:35`) throttled it. That's a drop-day problem of its own (see ladder M3).

## Diagnostic path
1. The symptom says "inventory held but not sold", so check the release mechanism: pending orders past `expiresAt` → the expiry job → its logs stopped at 18:42.
2. "Job stopped with no error" in BullMQ means the job was never scheduled, not that it failed. Check the queue itself:
   `getRepeatableJobs()` / `getJobSchedulers()`, `getDelayedCount()`, `KEYS bull:order-expiry:*`. They're empty.
3. Ask what deletes Redis keys without an error: expiry (TTL), `DEL`/`FLUSH`, or **eviction**. `evicted_keys` has been climbing since 18:40, the same time the logs stopped.
4. Ask what filled memory: `--bigkeys` / `MEMORY USAGE` / `SCAN` by prefix shows `cache:events:list:*` with **no TTL** (`TTL key` = -1).

## Fix
- **Separate the concerns:** put the queues on a Redis (or DB index on a separate instance) with `maxmemory-policy noeviction` and memory alerts.
  Put the cache on its own instance with `allkeys-lru` (or `volatile-lru` + TTLs). Never share an evicting Redis with BullMQ.
- **Cache hygiene in PR #57:** every key gets a TTL (`SET key val EX 5` for lists, 30 to 60 s for event detail with explicit invalidation). Build the key from the
  **parsed, normalized query** (`eventSearchSchema` output, sorted), not `request.url`. Don't cache `null` (it caches 404s forever for bot-probed slugs).
  Consider not caching availability-bearing fields at all, because `findBySlug` includes `ticketTiers` with live counts.
- **Make expiry independent of queue survival:** use a DB-driven sweeper that is idempotent and restart-safe, with `FOR UPDATE SKIP LOCKED` batches and a
  heartbeat row. Alternatively, have the worker verify its schedule at boot *and* every few minutes (`upsertJobScheduler`).
- **Recover now:** restart the workers (re-registers the schedule), then run a one-off release of expired `PENDING` orders **in batches**
  (`releaseReservation` is per order; don't release 480 in one transaction during a drop).

## Signals to alert on (the "can't be silent again" answer)
1. **Heartbeat, not errors:** `order_expiry_last_success_timestamp` older than 3 min → page. (A job that never runs produces no errors.)
2. **Business invariant:** `count(PENDING orders with expiresAt < now() - 2 min) > 0` for 5 min → page.
3. **Redis:** `evicted_keys` rate > 0 on the queue instance → page. `used_memory / maxmemory > 0.8` → warn. And `maxmemory-policy != noeviction` → CI/config check.

## "Can you just flush Redis?"
`FLUSHALL` deletes every queue: the delayed jobs, the repeatables, and any in-flight job state (`active` jobs lose their locks and data). The cache
empties, so every read goes to Postgres at the worst possible moment (a stampede, see curriculum 06). It does **not** release a single held ticket,
because holds live in Postgres (`reservedCount`). It fixes nothing and breaks more.

## Regression tests
- A config test: parse `docker-compose.yml` / IaC and assert the queue Redis has `noeviction`.
- Unit: `cached()` always sets a TTL, and the key excludes unknown query params (two URLs that differ only in `utm_*` produce one key).
- An integration test with a tiny `maxmemory` Redis (as in the lab): after N cache writes, the queue's repeatable job still exists.

## Model postmortem (short)
**Impact:** 480 tickets (32% of GA) were shown as sold out for ~40 minutes during the drop. Some buyers left.
**Root cause:** the queues shared a Redis that evicts keys under memory pressure. A cache without TTLs, keyed by raw URL, filled it, and the eviction removed the expiry job's schedule.
**Detection gap:** we alerted on errors. The failure produced none. We had no heartbeat or business-invariant alert.
**Action items:** split Redis by role with the right policies, fix the cache keys and TTLs, add heartbeat + invariant + eviction alerts, move expiry to an idempotent DB sweeper.

Links: [06 caching correctness](../../../opusorganize/apprenticeship/curriculum/06-caching-correctness.md) (key design, TTL, stampede),
[09 telemetry](../../../opusorganize/apprenticeship/curriculum/09-telemetry-correctness.md) (alerting on absence of a signal).
