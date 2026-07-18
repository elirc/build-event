# 01 Language Runtime Model

## Concept: JavaScript Async Work

JavaScript uses an event loop. `async` functions return promises; `await` yields control while I/O continues. In production, the important question is whether work is intentionally serial or accidentally serial.

**Repo examples:**

- Reservation retries wait with jitter in `apps/api/src/services/reservation.service.ts:32-44` and `apps/api/src/services/reservation.service.ts:156-158`.
- Reservation item validation and updates are serial inside a transaction in `apps/api/src/services/reservation.service.ts:63-106`. That is deliberate because inventory updates are order-dependent and must stay inside the transaction.
- QR generation after checkout uses `Promise.all` in `apps/api/src/services/order.service.ts:91-92`, which is parallel post-transaction side-effect work.
- Waitlist offers update entries serially in `apps/api/src/services/waitlist.service.ts:38-48`; this is simple, but a future notification service may need backpressure.

**Failure modes:**

- Parallelizing database writes inside a transaction without understanding locks.
- Serially generating many QR codes and increasing checkout latency.
- Swallowing errors in async callbacks, especially scanner code in `apps/web/src/app/scan/[eventId]/page.tsx:49-68`.

**Drill:** In `apps/api/src/services/order.service.ts:91-92`, explain why QR generation is outside the transaction. Then list one reason `Promise.all` can still be risky.

Self-grade:

- Basic: says "outside transaction is faster."
- Solid: mentions transaction lock time and retry behavior.
- Strong: also mentions partial QR failures and need for retry jobs.

## Concept: Node vs Browser Runtime

Node can access secrets, database clients, Redis, Stripe, and filesystem. Browser code can access user interactions, camera APIs, and public env vars. Mixing these boundaries leaks secrets or breaks builds.

**Repo examples:**

- Server secrets are validated in `apps/api/src/config.ts:4-20`.
- Browser-visible API calls use `NEXT_PUBLIC_API_URL` in `apps/web/src/lib/api-client.ts:18-20`.
- Scanner uses browser camera-facing `html5-qrcode` in `apps/web/src/app/scan/[eventId]/page.tsx:33-49`.
- Stripe secret operations are server-side in `apps/api/src/services/order.service.ts:29-49`; browser checkout uses publishable key in `apps/web/src/app/events/[slug]/checkout/page.tsx:1-31`.

**Failure modes:**

- Importing server-only modules into a Client Component.
- Putting a secret into `NEXT_PUBLIC_*`.
- Assuming Node globals exist in browser code.

**Drill:** Mark each file as browser, Next server render, Node API, or shared: `apps/web/src/app/page.tsx`, `apps/web/src/app/scan/[eventId]/page.tsx`, `apps/api/src/services/order.service.ts`, `packages/shared/src/schemas/event.schemas.ts`.

## Concept: Time, Randomness, And Determinism

Time and randomness make tests flaky unless controlled.

**Repo examples:**

- Event schema requires future starts in `packages/shared/src/schemas/event.schemas.ts:52-55`.
- Reservation expiration uses `Date.now()` in `apps/api/src/services/reservation.service.ts:118`.
- Slug suffix uses `Math.random()` in `apps/api/src/repositories/event.repository.ts:131-137`.
- Ticket code uses `crypto.randomBytes` in `apps/api/src/services/order.service.ts:97-99`.

**Failure modes:**

- Tests fail tomorrow because "future" fixture becomes past.
- Random slug collision is untested.
- Order numbers based on count are not deterministic under concurrency.

**Drill:** Design a test helper that creates "future event dates" relative to the test clock.

## Concept: Errors As Contracts

Errors are part of the API contract. A mid-level engineer asks whether callers can distinguish validation, authorization, conflict, and retryable failure.

**Repo examples:**

- `AppError` carries status/code/details in `apps/api/src/utils/errors.ts:1-11`.
- Error handler translates Zod and AppError in `apps/api/src/middleware/error-handler.ts:5-24`.
- Reservation throws conflict codes such as `SOLD_OUT` and `INSUFFICIENT_INVENTORY` in `apps/api/src/services/reservation.service.ts:77-85`.
- API client turns non-OK responses into `ApiError` in `apps/web/src/lib/api-client.ts:36-39`.

**Failure modes:**

- Returning `{ error }` with 200 status, as refresh route does for missing token in `apps/api/src/routes/auth.routes.ts:31-34`. Label this as investigate, not a confirmed bug, until expected client behavior is decided.
- Losing machine-readable error codes.
- Logging sensitive QR tokens or payment data.

**Drill:** Pick three errors and classify them as validation, auth, conflict, or retryable.
