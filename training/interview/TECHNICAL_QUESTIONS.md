# Technical questions: buildevent (20)

Answer out loud first, then in writing. Reference answers: `training/_answers/interview-technical.md`.

## API design
1. `POST /orders/reserve` can answer 201, 409 `SOLD_OUT`, 409 `EXISTING_CHECKOUT`, 429 and 503. For each, what should a well-behaved client do, and which ones carry `Retry-After`?
2. `/auth/refresh` returns 200 `{ error }` when the cookie is missing (`auth.routes.ts:33`). What breaks, and what's the correct response?
3. The availability endpoint returns `200 []` for an unknown event. Why does that matter more once a CDN caches it?

## Database
4. `reservation.service.ts` uses a version column **and** `Serializable`. Explain why the combination behaves worse than either alone under concurrency.
5. Why is `SELECT count(*) FROM "Order"` a bad way to generate `TIX-2026-000123`? Give two distinct failure modes.
6. An availability "view counter" was added as `UPDATE "TicketTier" SET "viewCount" = "viewCount" + 1`. What happens to read latency and why (incident 004)?
7. Expiry must release 2,400 holds within 2 minutes, with 2 sweeper replicas. Write the SQL shape and name the Postgres feature that lets the replicas split the work.

## Queues and async
8. Why does BullMQ require `maxmemory-policy noeviction`? What exactly disappears first under `allkeys-lru`, and why is there no error?
9. A worker is created at module import (`jobs/*.ts`). Name two operational problems this causes.
10. The QR queue has 4,000 waiting jobs. Is that bad? What single number would you alert on instead of depth?

## Timeouts, pools, degradation
11. Stripe's p50 goes to 1.5 s. Why did check-in at a different venue fail in incident 003? Walk through the pool.
12. What's the Stripe Node SDK's default timeout and retry count, and why does that matter for your request budget?
13. Liveness vs readiness: which one checks Postgres, and what goes wrong if liveness does?
14. Your Redis for rate limits and caching is down. Which features fail open and which fail closed? Justify one of each.

## Load testing and capacity
15. Why an arrival-rate executor in k6 for a drop? What is coordinated omission?
16. Use Little's law to size the Prisma pool for 60 reservations/s at 150 ms each. What else must fit under Postgres `max_connections`?
17. Why must the load test not log users in at T0? Use a number from this repo.

## Security (drop-day relevant only)
18. Why can't door phones verify today's QR codes offline safely, and what change fixes it?

## React / web
19. The Reserve button must not double-submit. Why is `disabled={pending}` alone not enough in React, and what do you add?

## Testing
20. Write the name and the three assertions of the single test that would have caught both incident 001's `main` behaviour and its PR.
