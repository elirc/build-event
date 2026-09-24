# Incident 001: "we fixed the 500s and the drop got slower"

**Branch:** `training/incidents/001-reserve-retry-storm` (one commit on top of `main`)
**Your job:** find the mechanism, prove it with a measurement, propose the fix, write the postmortem. Don't open `_answers/incident-001.md` until you've committed to a root cause in writing.

## What on-call saw
Two load rehearsals of the Jazz Night re-release (150 GA tickets) ran against staging with `training/tools/drop-sim.mts`.
Rehearsal 1 ran on `main`. Rehearsal 2 ran after PR #61 was merged. PR #61 was meant to stop buyers getting HTTP 500 on `POST /orders/reserve`.

```
# rehearsal 1 (main), 40 buyers at once, 1 ticket each, pool 9
POST /orders/reserve: n=40  p50=2883ms  p95=3579ms  max=3588ms
     35  Prisma P2034          <- surfaces as HTTP 500 {"error":"Internal server error"}
      5  ok
Tier: capacity=150 reserved=5  unsold stock left=145

# rehearsal 2 (PR #61), same load
POST /orders/reserve: n=40  p50=5405ms  p95=14265ms  max=14339ms   wall 14.4 s
     38  ok
      2  Prisma P2034

# rehearsal 2, same load + 20 browsers polling availability
POST /orders/reserve: n=40  p50=5639ms  p95=18420ms  max=18984ms
     27  ok
     13  Prisma P2028          <- "Unable to start a transaction in the given time."
GET availability:     p50=75ms  p95=670ms  max=3017ms

# rehearsal 2, 200 buyers
POST /orders/reserve: n=200  p50=4359ms  p95=11575ms  max=15303ms
    175  Prisma P2028
     25  ok
```

Postgres during rehearsal 2: `pg_stat_database` showed about 1 rollback for every 5 commits. CPU sat near 100% on the DB container for the whole run.

The product owner's summary: *"The 500s are gone, but now the button spins for 15 seconds, and with 200 people most still fail. It's worse."*

## Suspect PR #61: "retry serialization conflicts on reserve instead of returning 500/503"
```diff
-import type { Prisma, PrismaClient } from '@prisma/client';
+import { Prisma, type PrismaClient } from '@prisma/client';
 ...
-  const maxRetryAttempts = 5;
+  // On-sale spikes produce many conflicts; retry harder instead of surfacing 503s.
+  const maxRetryAttempts = 20;
+  const retryDelayMs = 10;
 ...
-          if (error instanceof OptimisticLockError && attempt < maxRetryAttempts - 1) {
-            await sleep(Math.random() * 100 * (attempt + 1));
+          if (isRetryableConflict(error) && attempt < maxRetryAttempts - 1) {
+            // Short, fixed delay keeps the happy path fast for the buyer.
+            await sleep(retryDelayMs);
             continue;
 ...
+function isRetryableConflict(error: unknown) {
+  if (error instanceof OptimisticLockError) return true;
+  // P2034: "Transaction failed due to a write conflict or a deadlock. Please retry your transaction"
+  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034';
+}
```

## Questions to answer in writing
1. Why did **main** fail 35 of 40 buyers when 145 tickets were left? Name the exact statements in `reservation.service.ts` and `order-number.ts` that conflict. (Hint: think about what `Serializable` has to protect.)
2. PR #61 raised the success rate. Explain why latency and DB load **also** went up. Put rough numbers on it: how many transaction *attempts* does one successful reservation cost?
3. Where do the P2028 errors come from, and why do they appear only when there are more callers or pollers?
4. Is "retry the serialization failure" wrong in itself? What would a correct retry policy look like? What would make retries unnecessary?
5. Propose a fix and a measurement that proves it. Run `drop-sim.mts` before and after.

Repro: `git worktree add ..\be-001 training/incidents/001-reserve-retry-storm`, then run `npm ci` or junction `node_modules` into it, then `prisma db push` to a scratch Postgres, then
`node --import tsx training/tools/drop-sim.mts reserve --buyers 40 --capacity 150 --pool 9` (copy `training/tools` into the worktree).
