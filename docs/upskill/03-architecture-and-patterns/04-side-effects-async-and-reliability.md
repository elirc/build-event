# 04 Side Effects, Async, And Reliability

## Side Effects Map

| Side Effect | Anchor | Reliability Concern |
| --- | --- | --- |
| Stripe PaymentIntent creation | `apps/api/src/services/order.service.ts:34-49` | External API can fail after order is reserved. |
| Stripe webhook handling | `apps/api/src/routes/webhook.routes.ts:10-43` | Signature verification and idempotency are critical. |
| QR image generation | `apps/api/src/services/order.service.ts:91-92`, `packages/ticket-renderer/src/qr.ts:34-48` | Post-transaction failure leaves tickets without QR. |
| Expire orders worker | `apps/api/src/jobs/expire-pending-orders.ts:12-27` | Worker must run and be idempotent. |
| Release seat holds worker | `apps/api/src/jobs/release-seat-holds.ts:9-23` | Worker must run and be observable. |
| Waitlist offers | `apps/api/src/services/waitlist.service.ts:31-49` | Currently updates DB only; notification side effect is absent. |

## Concepts

### Idempotency

Idempotency means repeated processing produces the same final state. Webhooks and jobs need it because retries are normal.

Repo anchor: `apps/api/src/routes/webhook.routes.ts:31-33` only completes if order is `PENDING`, which is an idempotency guard.

### Compensation

Compensation reverses earlier changes when a later step fails. Reservation release compensates for abandoned checkout by decrementing `reservedCount` in `apps/api/src/services/reservation.service.ts:140-150`.

### Backpressure

Backpressure prevents unbounded side effects from overwhelming systems. This repo processes expired orders in batches of 100 at `apps/api/src/jobs/expire-pending-orders.ts:17-20`.

### Timeout Handling

Timeouts bound how long resources stay held. Checkout expiration is set in `apps/api/src/services/reservation.service.ts:118`; seat hold expiration is set in `apps/api/src/services/seating.service.ts:23-31`.

## Risky Places To Investigate

- Webhook raw body: `apps/api/src/routes/webhook.routes.ts:16-24` reconstructs JSON if body is not a string/buffer. Stripe requires the exact raw payload bytes.
- QR generation after transaction: `apps/api/src/services/order.service.ts:91-92` should probably be retryable through a job.
- Waitlist position assignment: `apps/api/src/services/waitlist.service.ts:15-28` is not protected against concurrent joins.
- Repeatable jobs are registered at module load in `apps/api/src/jobs/expire-pending-orders.ts:12` and `apps/api/src/jobs/release-seat-holds.ts:11`; deployment should ensure this does not create duplicate schedules.

## Drill

For each side effect, answer: can it be retried, how do we know it failed, what data proves whether it already happened, and what should rollback do?
