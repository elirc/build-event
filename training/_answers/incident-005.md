# SEALED: Incident 005, QR queue backlog (worker concurrency 1)

## Root cause
- `new Worker('ticket-qr', …, { connection })` sets no `concurrency`, and **BullMQ's default is 1**. Each API process runs one job at a
  time: `findUniqueOrThrow` + `QRCode.toDataURL` (CPU) + `ticket.update`. That's roughly 60 to 75 ms per job, so about **13 to 16 jobs/s per process**.
- Arrival: 8,000 tickets in about 5 min ≈ **27 tickets/s** (one job per ticket via `addBulk`).
- Arrival above the drain rate means the backlog grows at about 11 to 14/s: peak ≈ **4,200 at 10:05** (the dashboard shows 4,180), then it drains at about 16/s
  (`completed` 4,020 → 6,900 between 10:05 and 10:08 = 2,880 / 180 s), so the last QR lands around 10:11. The worst-case "paid → usable" time is about **8 to 10 min**.
- Lab (run-verified 2026-09-24, `_answers/tools/inc005-qr-drain.mts`, one process): 400 tickets, webhooks acked in 8.4 s, and the last QR at
  t+30.7 s. That's about 13 tickets/s after the ack, which matches concurrency 1.

**Where it runs (Q2).** `jobs/ticket-qr.ts` constructs the `Worker` at **import time**, and `order.service.ts` imports it. So every process that
imports `order.service` runs a worker, which means every API replica. The worker shares the API's event loop:
`QRCode.toDataURL` is CPU-bound, so raising `concurrency` to 50 inside the API process would make request latency worse (the same event-loop
starvation that made webhook transactions exceed 5 s on `main`). It also creates its **own** `PrismaClient` (`ticket-qr.ts:6`), which is another
pool of `cpus*2+1` connections per process that nobody budgeted.

**Redis memory (Q3).** No `removeOnComplete` / `removeOnFail`, so every completed job hash is kept forever (lab: 400 jobs → 400 `completed`
entries and 404 keys after the run). At 8k tickets per drop that's about 30 MB per drop and it grows without bound. On an evicting Redis it would eventually push out queue state (incident 002).

**Retry policy.** `attempts: 8, backoff fixed 500 ms`: if the DB is the reason jobs fail, fixed short retries add load to the DB exactly when it's
struggling. That's the same retry-storm shape as incident 001, in a queue.

## Fix
1. **Run workers in their own process** (`apps/api/src/worker.ts` entrypoint, separate deployment). Never construct a `Worker` as an import side effect.
   The API imports only a `Queue` producer.
2. **Size concurrency from the SLO.** Target drain ≥ 2× peak arrival. Peak 27/s at ~70 ms/job → 27 × 0.07 ≈ 2 jobs in flight is the
   *minimum*. Use `concurrency: 8` per worker process and 2 processes for headroom, and check that the extra DB connections fit the pool budget
   (`connection_limit` for the worker's client ≥ concurrency).
3. **One job per order, not per ticket** (4× fewer jobs and Redis writes), with `jobId: order:<id>:qr` for dedupe (curriculum 02).
4. **Retention:** `removeOnComplete: { age: 3600, count: 1000 }`, `removeOnFail: { age: 7 * 86400 }`.
5. **Retries:** `attempts: 5, backoff: { type: 'exponential', delay: 1000, jitter: 0.5 }` (`jitter` is in BullMQ 5's `BackoffOptions`, see `node_modules/bullmq/dist/esm/interfaces/backoff-options.d.ts`). Failed jobs go to a
   visible failed set with an alert, not silent loss.
6. **Question the queue (Q4).** `generateTicketQR` (`packages/ticket-renderer/src/qr.ts:34-48`) encodes a **deterministic** JWT
   (`noTimestamp: true`) of `{tid, eid, code}`. The image can be **rendered on read** (on the tickets page, or client-side from the token), so there's nothing
   to precompute and nothing to store: no queue, no backlog, no 20 KB `qrCodeDataUrl` column per ticket. The honest trade-off: the email
   attachment still needs a render at send time, and you'd do that in the email job, which is async anyway.

## SLO and alerts (Q5)
- **SLO:** 99% of tickets are usable (QR available) within **60 s** of `payment_intent.succeeded`, measured per drop.
- **Alerts:** `oldest waiting job age > 30 s` (page during on-sales), `waiting > drain_rate × 60` (a projected breach), `failed > 0` in 5 min,
  and queue Redis `used_memory` growth with no matching drop in completed-job retention.
- Queue **depth alone isn't enough**. Age of the oldest job is the user-facing signal (curriculum 09: alert on the thing users feel).

## Regression tests
- Worker config test: `concurrency ≥ N`, `removeOnComplete` set, and no `Worker` constructed when importing `order.service`
  (import the module in a test with no Redis available. It must not try to connect).
- A drain test in CI with a Redis service: enqueue 200 jobs and assert all are done within the target time on the CI runner (a coarse bound, but it catches concurrency 1).

## Model postmortem (short)
**Impact:** during the 8k-ticket drop, buyers waited up to ~10 min for a usable ticket, and confirmation emails went out without a QR.
**Root cause:** the new QR queue ran with BullMQ's default concurrency of 1 inside the API process, below the peak arrival rate.
**Contributing:** a worker created as an import side effect, no retention settings, no age-based queue alert, and no load rehearsal of the async path.
**Action items:** a dedicated worker process with sized concurrency, per-order jobs, retention, age-of-oldest-job alerting, and an evaluation of render-on-read.
