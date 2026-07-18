# 06 Architecture Critique

## Strong Design Choices

1. Shared Zod schemas provide a clear contract starting point. Evidence: event schemas in `packages/shared/src/schemas/event.schemas.ts:14-71` and route parsing in `apps/api/src/routes/event.routes.ts:40-42`.
2. Reservation logic is service-owned and transaction-based, not spread through route handlers. Evidence: `apps/api/src/services/reservation.service.ts:16-158`.
3. Optimistic locking on `TicketTier.version` addresses oversell risk. Evidence: schema field in `apps/api/prisma/schema.prisma:156-157` and update condition in `apps/api/src/services/reservation.service.ts:88-96`.
4. Resource-specific event authorization exists. Evidence: `apps/api/src/middleware/auth.ts:25-48`.
5. QR signing is isolated in a reusable package. Evidence: `packages/ticket-renderer/src/qr.ts:10-48`.
6. CI runs typecheck, tests, and build with Postgres/Redis services. Evidence: `.github/workflows/ci.yml:11-52`.

## Confirmed Gaps

| Gap | Evidence | Impact | Suggested Path |
| --- | --- | --- | --- |
| Sparse tests | Only one test in `apps/api/tests/auth-schemas.test.ts:1-16` | High-risk logic lacks regression coverage | Add service and route tests for reservation, auth, check-in, checkout. |
| Web create form not integrated | Submit logs in `apps/web/src/app/organizer/events/new/page.tsx:48-52` | UI appears complete but does not persist | Add authenticated API call, mutation state, error display, tests. |
| No promo flow implementation | Promo model exists in `apps/api/prisma/schema.prisma:353-376`; no promo route/service found | Product feature incomplete | Add promo validation/application in reservation/order service. |
| No real notification service | Waitlist offers only update DB in `apps/api/src/services/waitlist.service.ts:38-48` | Users never receive offers | Add notification abstraction and outbox/job. |

## Possible Risks To Investigate

| Risk | Evidence | Why It Matters | Confidence |
| --- | --- | --- | --- |
| Stripe raw-body verification may fail | `apps/api/src/routes/webhook.routes.ts:16-24` reconstructs JSON if body is object | Stripe signatures require exact raw bytes | Medium |
| Concurrent order numbers may collide | `apps/api/src/services/order-number.ts:4-8` uses `order.count()` | Two transactions can count same value | Medium |
| Duplicate check-in race | `apps/api/src/services/checkin.service.ts:24-48` reads then updates ticket | Two scanners might both pass read before update | Medium |
| Waitlist position race | `apps/api/src/services/waitlist.service.ts:15-28` reads last position then creates | Concurrent joins can compute same next position | Medium |
| Demo fallback hides outages | `apps/web/src/app/page.tsx:31-32`, `apps/web/src/app/events/[slug]/page.tsx:53-68` | Production users may see stale fake data | High for production, low for portfolio demo |
| Dev secret defaults | `apps/api/src/config.ts:5-17` | Production misconfiguration risk | Medium |

## If I Owned This Repo For Three Months

1. Add test harness and coverage for reservation/check-in/webhooks.
   - Migration path: create integration test setup using Postgres/Redis from CI services.
   - Test strategy: concurrent reservation tests, route auth tests, webhook idempotency tests.
2. Harden checkout/webhook idempotency.
   - Migration path: raw-body parser, webhook event audit table, idempotency keys.
   - Test strategy: replay same webhook twice; simulate QR failure.
3. Complete organizer event creation.
   - Migration path: API client mutation, auth state, server error mapping, route tests.
   - Test strategy: form validation, API create happy/failure paths.
4. Unify seat holds with order reservations.
   - Migration path: add seat selection to reserve payload, transactionally bind seats to order/tickets.
   - Test strategy: partial seat failure, hold expiry, completion marks seats sold.
5. Add observability.
   - Migration path: structured logs around reservation id, order id, event id; worker logs; health route.
   - Test strategy: local smoke test and log assertions where practical.

## Senior Drill

Write a one-page RFC for "Make reservation checkout production-safe for high-demand onsales." Include invariants, migration plan, tests, rollback, and observability.
