# Flashcards: buildevent (24)

| # | Front | Back |
|---|---|---|
| 1 | Error Postgres raises at Serializable when you update a row changed after your snapshot | `could not serialize access due to concurrent update` → Prisma P2034 (`reservation.service.ts:131`) |
| 2 | Prisma P2028 | Interactive transaction problem: couldn't start within `maxWait` (2 s default) **or** it expired (5 s `timeout`) |
| 3 | Prisma P2024 | Timed out waiting for a pool connection (`pool_timeout` 10 s default) |
| 4 | Default Prisma pool size | `num_physical_cpus * 2 + 1`, e.g. 5 on 2 vCPU. Set `connection_limit` in `DATABASE_URL` |
| 5 | Measured: 40 concurrent reserves on `main` | 5 ok / 35 × 500, with 145 of 150 tickets left |
| 6 | Single-statement inventory decrement | `UPDATE … SET reserved = reserved + q WHERE id = $1 AND total - sold - reserved >= q`, then check the row count |
| 7 | Why not `count(*)` for order numbers | duplicates under concurrency + a whole-table predicate read. Use a sequence |
| 8 | BullMQ required Redis policy | `maxmemory-policy noeviction` (compose has `allkeys-lru`, `docker-compose.yml:23`) |
| 9 | Why eviction killed expiry silently | the repeatable job reschedules only when processed. Once it's evicted, nothing runs and nothing errors |
| 10 | Three alerts for incident 002 | a heartbeat `last_success` age, PENDING past `expiresAt`, `evicted_keys` rate on the queue Redis |
| 11 | BullMQ Worker default concurrency | 1 (`bullmq/dist/esm/classes/worker.js:31`) |
| 12 | Queue alert better than depth | age of the oldest waiting job / time-to-usable-ticket |
| 13 | Stripe Node SDK defaults | timeout 80 s, `maxNetworkRetries` 1 |
| 14 | Rule for network calls and transactions | never await a network call inside `$transaction` (incident 003) |
| 15 | Bulkhead in this repo | separate pools/limiters for check-in, webhooks and checkout, so one can't starve the others |
| 16 | Hot-row smell | any write to `TicketTier` on a read path (incident 004's `viewCount`) |
| 17 | Rate limit vs admission control | rate = arrivals per window (abuse). Admission = in-flight/admitted count (capacity) |
| 18 | `@fastify/rate-limit` on `main` | global 100/min per IP, in-memory, per instance, applies to webhooks and check-in (`server.ts:35`) |
| 19 | Little's law | in-flight = arrival rate × time in system |
| 20 | Coordinated omission | closed-model load tests slow down with the server and hide the stall. Use arrival-rate executors |
| 21 | Why no login in the k6 drop test | bcryptjs cost 12 ≈ 1.3 s/compare here, so you'd benchmark bcrypt |
| 22 | Safe offline QR verification | ES256 (public key on devices) + `kid` rotation. HS256 lets any device forge |
| 23 | Paid-but-expired race | the webhook arrives after the sweeper expired the order. The sweeper must skip orders with an in-flight PaymentIntent |
| 24 | Real "claimed but not true" items on `main` | expiry workers never started, webhook signature on a re-serialized body, stub checkout, demo-data fallbacks |
