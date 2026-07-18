# 01 Boundaries And Layers

## Layer Map

| Layer | Owns | Example | Must Not Own |
| --- | --- | --- | --- |
| UI route/page | Render, local fetching, user workflows | `apps/web/src/app/events/[slug]/page.tsx:71-144` | Inventory consistency |
| UI client component | Browser interaction and local state | `apps/web/src/components/events/TicketSelector.tsx:8-74` | Database writes |
| API route | HTTP path, preHandlers, request parsing, status code | `apps/api/src/routes/order.routes.ts:13-21` | Deep domain invariants |
| Middleware | Cross-route auth/security checks | `apps/api/src/middleware/auth.ts:4-48` | Business transactions |
| Service | Domain rules, transactions, side effects coordination | `apps/api/src/services/reservation.service.ts:52-132` | JSX rendering |
| Repository | Query construction and selected includes | `apps/api/src/repositories/event.repository.ts:45-85` | HTTP response shape |
| Persistence schema | Durable model, relations, indexes | `apps/api/prisma/schema.prisma:10-376` | UI-specific copy |
| Worker | Async/repeated side effects | `apps/api/src/jobs/expire-pending-orders.ts:14-27` | Request/response lifecycle |
| Shared package | Runtime-agnostic contracts | `packages/shared/src/schemas/event.schemas.ts:1-71` | Secrets or database clients |

## Good Boundaries

- Event creation uses shared Zod schema at route level and service-level invariants separately. See `apps/api/src/routes/event.routes.ts:40-42` and `apps/api/src/services/event.service.ts:25-40`.
- Reservation route delegates business logic to a service. See `apps/api/src/routes/order.routes.ts:13-21` and `apps/api/src/services/reservation.service.ts:16-158`.
- QR signing is isolated in `packages/ticket-renderer/src/qr.ts:10-48`, making scanner and order services depend on a small package boundary.

## Boundary Leaks Or Investigations

- Web event list and detail pages contain demo fallback behavior in `apps/web/src/app/page.tsx:31-32` and `apps/web/src/app/events/[slug]/page.tsx:53-68`. This is useful for demos but can blur error handling ownership.
- Seat hold route is in `order.routes.ts` at `apps/api/src/routes/order.routes.ts:48-62`. It may deserve a dedicated seating route as the feature grows.
- Web form submit logs values instead of calling API in `apps/web/src/app/organizer/events/new/page.tsx:48-52`; this is an incomplete boundary, not a bug in isolation.

## Drill

For "apply promo code to order," assign responsibilities to UI, route, shared schema, service, repository/Prisma, and tests.

Self-grade:

- Basic: names files.
- Solid: separates transport from domain rules.
- Strong: includes idempotency, auditability, and rollback concerns.
