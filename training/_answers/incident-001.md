# SEALED: Incident 001, reserve retry storm

## Root cause (two layers)
**Layer 1, already on `main`: the reservation design turns contention into failures.**
- `attemptReservation` runs as a `Serializable` interactive transaction (`apps/api/src/services/reservation.service.ts:52-131`, isolation at `:131`).
  Inside it: read the tier (`:64`), a version-checked `updateMany` (`:88-96`), then `generateOrderNumber(tx)` (`order-number.ts:6`), which runs
  **`SELECT count(*) FROM "Order"`**, and finally `order.create`.
- The designed conflict path is: B's `updateMany ... WHERE version = old` matches 0 rows, so B throws `OptimisticLockError` and retries with jitter.
  But at `Serializable` (and at REPEATABLE READ) Postgres doesn't wait-and-recheck. When B tries to update a tier row that A changed
  after B's snapshot, Postgres aborts B with **`could not serialize access due to concurrent update`**, and Prisma surfaces that as **P2034**.
  The lab's Postgres log showed exactly this: **750 × `could not serialize access due to concurrent update`** and no other serialization error.
  So the isolation level silently replaced the optimistic-lock design with hard failures.
- `count(*)` over `Order` inside the same Serializable transaction is a second, latent problem. It's a predicate read over the whole table,
  so reservations for *different* events can also conflict (`read/write dependencies`). That wasn't observed in the single-event rehearsal,
  but it's a cross-event coupling you don't want.
- `reserveTickets` retries **only** `OptimisticLockError` (`:36`). P2034 falls through to `error-handler.ts:23`, which returns **HTTP 500**.
  The rehearsal result on main was 35/40 buyers getting 500 while 145/150 tickets remained.
- The order-number scheme is also a correctness bug. Two transactions that both succeed can compute the same `count + 1`, and the second insert then hits `orderNumber @unique` (P2002), which is another 500.

**Layer 2, PR #61: retries amplify the contention instead of resolving it.**
- 20 attempts × a **fixed 10 ms** delay (no jitter, no growth). All the losers of a round wake up together and collide again. That's a synchronized thundering herd.
- Each attempt is a whole interactive transaction: BEGIN, read the tier, update, count(*), insert, COMMIT, which is 6+ round trips on a pooled connection.
  With N buyers contending, roughly one wins per "round", so completing N buyers costs on the order of N²/2 attempts. With 40 buyers that's hundreds of transactions.
  That matches the 14 s wall time, the DB CPU and the rollback ratio.
- Every attempt needs a pool connection, and `$transaction` waits at most `maxWait` = **2 s** (the Prisma default) for one. As soon as callers
  outnumber the pool (200 buyers, or 40 buyers plus 20 pollers), attempts fail with **P2028 "Unable to start a transaction in the given time"**.
  PR #61 doesn't retry P2028, so those also become 500s. That's why 200 buyers still saw 175 failures.

Retrying serialization failures isn't wrong in itself. Postgres's documentation says SSI requires it. The mistakes were: (a) retrying a
failure that is *structural* (every transaction conflicts), (b) retrying without jittered exponential backoff or a time budget, and (c) retrying without admission control.

## Diagnostic path a senior takes
1. Classify the errors. 500s come from P2034 on main and from P2028 after the PR. Different codes mean different mechanisms (conflict vs pool wait).
2. Count attempts, not requests. Add a counter per attempt, or compare `pg_stat_database.xact_commit + xact_rollback` before and after the run. The retry multiplier is the smoking gun.
3. Ask *why* transactions conflict when stock remains. Read the **Postgres log**, not just the app log: `could not serialize access due to concurrent update`
   points at the tier row plus the isolation level. Then read what else the transaction touches: **`count(*)` over `Order`** is global across all events.
4. Check whether the pool is the bottleneck: P2028 plus `pg_stat_activity` showing up to 9 active connections.

## Fix (measured with `drop-sim.mts` on this laptop, 2026-09-24)
1. **Make the inventory decrement a single conditional statement** at READ COMMITTED. The row lock serializes buyers, and the `WHERE` is the capacity check:
   ```ts
   const updated = await tx.$executeRaw`
     UPDATE "TicketTier" SET "reservedCount" = "reservedCount" + ${q}, version = version + 1
      WHERE id = ${tierId} AND "totalCapacity" - "soldCount" - "reservedCount" >= ${q}`;
   if (updated === 0) throw new AppError(`${tier.name} is sold out`, 409, 'SOLD_OUT');
   ```
   Drop `Serializable` and drop the optimistic retry loop. Nothing is left to retry, because a blocked UPDATE waits on the row lock and then re-checks the condition.
2. **Order numbers without `count(*)`:** use a Postgres `SEQUENCE` (`nextval`) or a random or ULID-based suffix. Never count a table to make an ID.
3. **Admission control:** at most *k* reservation transactions in flight per process, with *k* below the pool size so reads always have a connection.
   Excess callers wait for a short, bounded time and then get **503 + `Retry-After`**. Upstream, add a waiting room (ladder M3).

Measured (40 buyers + 20 pollers / 200 buyers, capacity 150, pool 9):

| | main | PR #61 | fix (1+2) | fix (1+2+3, k=6, 5 s queue) |
|---|---|---|---|---|
| 40 buyers: ok / 5xx | 5 / 35 | 27 / 13 | 32 / 8 (P2028) | 26 / **0** (14× 503 BUSY) |
| 40 buyers: availability p95 | 1,926 ms | 670 ms | 897 ms | **253 ms** |
| 200 buyers: ok / 5xx | 3 / 197 | 25 / 175 | 66 / 134 | 76 / **0** (124× 503 BUSY) |
| counters match orders | yes | yes | yes | yes |

Honest reading: this laptop's whole stack does roughly 10 to 12 reservations/s. The fix doesn't make Postgres faster. It turns
**unbounded 5xx and 15 s spins into fast, correct answers** (201, 409 SOLD_OUT, or 503 with Retry-After), and it stops reserve traffic from starving reads.
Real throughput headroom comes from shorter transactions (one CTE for update + insert), a bigger pool per instance, and the waiting room.
The exact patch used for these measurements is `_answers/ladder-M1-reference.diff` (lab-grade, not production-grade). Reproduce it yourself as ladder M1 first.

## Regression tests
- Integration (real Postgres, e.g. Testcontainers or a CI service): 50 concurrent `reserveTickets` for capacity 20 must give exactly 20 successes,
  30× 409 `SOLD_OUT`, **zero** 5xx, and `reservedCount == Σ pending order qty`. This one test catches both layers.
- Two concurrent reservations for **different events** both succeed (this catches the global `count(*)` conflict).
- Unit: the retry policy (if you keep any) uses exponential backoff with full jitter and a total time budget below the client timeout.

## Model postmortem (short)
**Impact:** in rehearsal, most buyers got 500s (main) or 15 s spins (PR #61) while inventory remained. On a real drop that's lost sales, plus a support wave.
**Root cause:** running the version-checked update at `Serializable` makes every concurrent update of the tier row abort (P2034 → 500) instead of taking
the designed optimistic-retry path. PR #61 retried those aborts with no backoff, which multiplied DB work and exhausted the pool.
**Why we missed it:** there is no concurrent test and no load rehearsal before merge. The only API test is a Zod schema test (`apps/api/tests/auth-schemas.test.ts`).
**Action items:** single-statement conditional decrement (owner: API), sequence-based order numbers, admission control + 503/Retry-After, the
concurrent integration test in CI, an attempts-per-success metric with an alert on retry ratio > 2, and `drop-sim` in the release checklist for on-sale features.

Links: curriculum [03 concurrency races](../../../opusorganize/apprenticeship/curriculum/03-concurrency-races.md) (the check-then-act part is
covered there. This incident is about *throughput under contention*, which is the new part).
