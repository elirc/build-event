# SEALED: M1 inventory under spike

## Reference analysis
1. **The dominant error** in the Postgres log is `could not serialize access due to concurrent update` (the lab showed 750 of them and nothing else).
   The cause is the isolation level at `reservation.service.ts:131` (`Serializable`). At READ COMMITTED the version-checked `updateMany` (`:88-94`) would
   *wait* for the row lock, re-check `version`, match 0 rows, and take the designed `OptimisticLockError` path. At Serializable it aborts instead (P2034), and
   the loop at `:36` doesn't catch it, so the result is a 500.
2. **Statements in the transaction:** tier `findUnique` (needed for validation, *could* be outside), the conditional update (**must** be inside), `order.count()`
   for the number (**must not exist**), and `order.create` + items (inside, so a failed insert rolls back the decrement). The `existingPending` check (`:16-30`)
   is outside, which is fine as a UX guard but racy (two tabs) and not a correctness guard. Link curriculum 03, don't fix it here.
3. **Designs at 200 concurrent buyers**
   | | lock hold | round trips in tx | behaviour |
   |---|---|---|---|
   | (a) Serializable + retry P2034 | short per attempt, but many attempts | ~6 × attempts | O(N²) attempts, pool exhaustion (incident 001) |
   | (b) `SELECT … FOR UPDATE` then UPDATE | read + update + insert | ~5 | correct, serialized on the row, longer hold |
   | (c) single conditional UPDATE | update + insert | ~3 | correct, shortest hold, no retry loop |
   (c) is the best fit. For the shortest possible hold, make the UPDATE and the INSERT one statement (a CTE) or move the order insert *after*
   the decrement in a tiny transaction.
4. **P2028** comes from Prisma's interactive transaction `maxWait` (2 s default) while waiting for a pool connection. Request #201 should **not** wait 2 s
   and then 500. It should hit an in-process admission limit first and get 503 + `Retry-After` quickly (or wait briefly, bounded by the budget).
5. **Smallest "never 500":** catch P2034/P2028 and map them to 503. That's honest but leaves throughput terrible. **What to ship:** (c) + a sequence-based order number
   + an admission cap below the pool size + 503 mapping as a safety net.

## Measured (this laptop, 2026-09-24; patch = `ladder-M1-reference.diff`)
| run | main | (c)+seq-free order no. | + admission (k=6, 5 s wait) |
|---|---|---|---|
| 40 buyers + 20 pollers: ok / 5xx / 503 | 5 / 35 / 0 | 32 / 8 / 0 | 26 / 0 / 14 |
| availability p95 | 1,926 ms | 897 ms | 253 ms |
| 200 buyers: ok / 5xx / 503 | 3 / 197 / 0 | 66 / 134 / 0 | 76 / 0 / 124 |
The DoD's "p95 < 1.5 s for 409/503" was **not** met by the lab patch (the 503s arrive after the 5 s queue wait). Tune the wait down to 1 s and re-measure.
That tuning is part of the exercise. Stack throughput on this laptop is ~10 to 12 reservations/s, so that's the honest ceiling. Say so in the PR.

## Tests (reference)
- `tests/reserve.concurrency.int.test.ts`: create a tier with capacity 20 and 50 users, `Promise.all` 50 × `reserveTickets` → exactly 20 fulfilled, 30 rejected with
  `AppError 409`, `reservedCount === 20`, `sum(orderItems.quantity where PENDING) === 20`.
- Two events, one buyer each, 20 rounds concurrently → all succeed (guards against global coupling).
- The order-number migration: `CREATE SEQUENCE order_number_seq` in `prisma/migrations` (note: `.gitignore` currently **ignores** `apps/api/prisma/migrations`,
  so the repo relies on `db push`. Raise that in the PR; a sequence needs a real migration).

## Rubric
- Pass: 0 × 5xx at 40 and 200 buyers with the invariant holding, both integration tests, and no `count(*)`.
- Strong: before/after table in the PR, explains *why* Serializable changed the failure mode, admission cap sized from the pool, and notices the ignored migrations folder.
- Red flag: "fixed" by raising retries or `maxWait` (that's incident 001 and incident 003).
