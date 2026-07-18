# 06 Observability And Operations

## Current Observability

- Fastify logger is configured in `apps/api/src/server.ts:21-30`.
- Request IDs use `crypto.randomUUID()` at `apps/api/src/server.ts:29`.
- Error handler logs errors in `apps/api/src/middleware/error-handler.ts:5-6`.
- Workers currently do not log success/failure in `apps/api/src/jobs/expire-pending-orders.ts:14-27` or `apps/api/src/jobs/release-seat-holds.ts:14-23`.

## How Would I Know This Broke?

| Flow | Symptom | Needed Signal |
| --- | --- | --- |
| Event discovery | Empty/demo list unexpectedly | API error rate, frontend error banner, route logs. |
| Reservation | Inventory conflicts or oversell | Reservation success/conflict metrics, tier invariant check. |
| Checkout | Paid users without tickets | Webhook processing logs, order status dashboard. |
| QR generation | Tickets missing QR | QR generation job/error metric. |
| Check-in | Slow door scanning | scan latency, invalid QR rate, duplicate scan rate. |
| Seat holds | Seats stuck held | worker heartbeat, expired held seat count. |
| Waitlist | Offered users not notified | notification outbox depth, delivery status. |

## Recommended Signals

- Structured log fields: `requestId`, `userId`, `eventId`, `orderId`, `ticketId`, `tierId`.
- Metrics: reservation attempts/success/conflict, checkout completion, webhook latency, scan latency, worker released counts.
- Health endpoints: API process, DB connectivity, Redis connectivity.
- Alerts: pending orders past expiry, webhook failures, QR generation failures, worker heartbeat missing.

## Local vs Production

- Local Docker services are in `docker-compose.yml:1-20`.
- CI has Postgres and Redis services in `.github/workflows/ci.yml:11-28`.
- Production needs separate secret management, HTTPS, worker process supervision, database migrations, and Stripe webhook endpoint config.

## Drill

Design one log line for reservation success and one for reservation conflict. Include fields and why each matters.
