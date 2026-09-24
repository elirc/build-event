# SEALED: Incident 004, an analytics counter on the inventory row (hot row)

## Root cause
`getAvailability` now starts with `UPDATE "TicketTier" SET "viewCount" = "viewCount" + 1 WHERE "eventId" = $1 AND "isActive"`.
Every page poll becomes a **write to the same one to three rows**, and those rows are also the inventory rows every reservation writes.

- **Row locks serialize the readers (Q2).** An UPDATE takes a row-level lock that's held until the statement's transaction commits.
  Sixty concurrent pollers on one tier queue on that single row lock (`Lock:transactionid` = waiting for the other transaction to finish,
  `Lock:tuple` = queued behind another waiter for the same tuple). A read endpoint that used to run fully in parallel (MVCC reads don't block)
  now runs **one at a time per row**. Throughput collapses to about `1 / (lock hold time)`: 972 → 334 req/s, p50 47 → 167 ms in the lab.
- **"Can't cause optimistic-lock conflicts" is half true (Q1).** It doesn't bump `version`, so `updateMany … WHERE version = v` still matches.
  But reservations and pollers now **wait on each other's row locks**. On `main`, where reservations run at `Serializable`, every poll that
  commits between a reservation's snapshot and its update also causes `could not serialize access due to concurrent update` (P2034 → 500).
  After the ladder M1 fix (READ COMMITTED) there's no abort, but every reservation waits behind the poll queue: in the mixed run, availability p50 went 51 → 301 ms.
- **MVCC churn (Q3).** Each UPDATE writes a new tuple version. 10,648 updates in 12 s on a 1-row tier means about 3,200 dead tuples per hour per 1,000 req/s.
  Most were HOT updates (`n_tup_hot_upd = 10,516`), because `viewCount` isn't indexed. That keeps index bloat down, but the heap page still churns and
  autovacuum has to keep up during the sale. If anyone ever indexes `viewCount` (e.g. "sort by trending"), HOT stops, and every update
  also writes every index on `TicketTier`, so bloat and WAL volume jump.

## Lab evidence (run-verified 2026-09-24, `drop-sim.mts browse --pollers 60 --seconds 10 --pool 9`)
```
main:    throughput 972 req/s   p50 47 ms  p95 136 ms
PR #66:  throughput 334 req/s   p50 167 ms p95 281 ms     pg_stat_activity: Lock:transactionid, Lock:tuple
mixed (100 reservers + 40 pollers, M1 fix applied): availability p50/p95 51/99 ms → 301/570 ms
```
Honest caveat: on this laptop the reservations in the mixed run *didn't* get worse (88 ok vs 48 ok). The pollers were throttled by the lock
queue and so used fewer pool connections, which left more for reserve transactions. The clear, reproducible harm is to the read path's latency and throughput. Measure your own environment before claiming more.

## Diagnostic path
1. Read endpoint slower with unchanged plans → look at **waits**, not plans. `pg_stat_activity.wait_event_type = 'Lock'` on a read endpoint is the tell.
2. `pg_stat_user_tables.n_tup_upd` for a table that should be read-mostly: 10k updates in 12 s on one row.
3. `pg_stat_statements` ordered by calls: the `UPDATE "TicketTier" SET "viewCount"` statement is at the top, next to the availability SELECT.

## Fix: keep the feature, move the write off the hot row
- **Option A (ship this): count in Redis, not Postgres.** Per-tier `INCR demand:{tierId}:{minuteBucket}` with `EXPIRE 10m` (or a HyperLogLog `PFADD`
  of viewer IDs for *unique* viewers). The widget sums the last 5 buckets. It costs O(1) and has no row locks, and it's approximate by design, which is fine for "people looking right now".
  Must live on the **cache** Redis (evictable), not the queue Redis (see incident 002).
- **Option B: sample + batch in Postgres.** Count in process memory and flush `viewCount += n` once every 10 s per instance, or write 1 in 100 polls ×100.
  That's 1 write per 10 s instead of 100 per second. The number is still approximate, and it adds no new infrastructure.
- **Option C: derive from logs/analytics.** The access log already records every `GET …/availability`. It's the most accurate option and adds zero load on the request path,
  but it has minutes of lag.
- Whatever you pick, **drop the column from `TicketTier`**. Inventory rows should be touched only by inventory changes (expand/contract: stop writing, deploy, then drop the column; see curriculum 07).

## Regression tests / guards
- A test that `getAvailability` issues **no write statements** (a Prisma `$on('query')` or middleware spy that asserts only SELECTs ran).
- A load gate in the release checklist: the `drop-sim browse` throughput must be within 20% of the previous release.
- Canary alerting (Q5): per-route p95 compared between canary and baseline, and `pg_stat_activity` lock-wait count > N for 1 min.

## Model postmortem (short)
**Impact:** event-page availability latency tripled and per-instance read capacity fell by two thirds, the day before a drop.
**Root cause:** an analytics counter was implemented as an UPDATE on the inventory row, which turned a parallel read path into a serialized write path on the hottest row in the system.
**Action items:** move demand counting to Redis buckets, add a no-writes-on-read test, add a lock-wait alert, and add drop-sim to the canary checklist.
