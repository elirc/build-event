# 02 File Reading Order

## Junior Path

| Order | File | Why It Matters | Do Not Get Distracted By |
| --- | --- | --- | --- |
| 1 | `README.md:1-35` | Project identity and setup. | Production-readiness language; this is still a scaffold. |
| 2 | `package.json:6-21` | Scripts and workspace graph. | Dependency versions at first pass. |
| 3 | `apps/web/src/app/layout.tsx:1-38` | Global shell and navigation. | Icon details. |
| 4 | `apps/web/src/app/page.tsx:23-108` | Event list data flow and rendering. | CSS class tuning. |
| 5 | `apps/web/src/app/events/[slug]/page.tsx:46-163` | Event detail, availability fetch, ticket panel. | The hero image implementation. |
| 6 | `apps/web/src/components/events/TicketSelector.tsx:1-74` | Client state for ticket quantities. | Checkout not being wired here yet. |
| 7 | `packages/shared/src/schemas/event.schemas.ts:14-71` | Shared validation model. | Every Zod method; focus on cross-field rules. |
| 8 | `apps/api/src/server.ts:20-49` | Backend composition root. | Logger formatting. |
| 9 | `apps/api/src/routes/event.routes.ts:13-64` | Public and organizer event endpoints. | Fastify plugin mechanics. |
| 10 | `apps/api/tests/auth-schemas.test.ts:1-16` | Current test style. | Test coverage is intentionally sparse. |

## Mid-Level Path

| Order | File | Why It Matters | What To Look For |
| --- | --- | --- | --- |
| 1 | `apps/api/prisma/schema.prisma:10-376` | Domain model, relationships, indexes. | Invariants implied by fields and unique indexes. |
| 2 | `apps/api/src/middleware/auth.ts:4-48` | Authentication and resource-specific authorization. | IDOR prevention and event team access. |
| 3 | `apps/api/src/services/event.service.ts:25-96` | Business validation beyond Zod. | Capacity and publish invariants. |
| 4 | `apps/api/src/repositories/event.repository.ts:45-85` | Query shape for browsing. | Pagination, filtering, selected includes. |
| 5 | `apps/api/src/routes/order.routes.ts:13-63` | Reservation, checkout, order, seat routes. | What is protected by `authenticate`. |
| 6 | `apps/api/src/services/reservation.service.ts:16-158` | Core concurrency flow. | Retry loop, transaction, optimistic lock. |
| 7 | `apps/api/src/services/order.service.ts:11-99` | PaymentIntent, completion, ticket issuance, QR side effect. | Transaction boundary vs post-transaction side effect. |
| 8 | `apps/api/src/services/checkin.service.ts:7-58` | QR verification and state transition. | Double-scan behavior and authorization boundary. |
| 9 | `apps/api/src/services/seating.service.ts:6-47` | Seat chart and holds. | Partial-hold rollback behavior. |
| 10 | `.github/workflows/ci.yml:42-52` | CI expectations. | Which checks block merges. |

## Senior Path

| Order | File | Senior Question |
| --- | --- | --- |
| 1 | `apps/api/src/services/reservation.service.ts:52-132` | Does this actually prevent oversell under high contention? What tests prove it? |
| 2 | `apps/api/src/services/order-number.ts:1-8` | Can order number generation collide under concurrency? |
| 3 | `apps/api/src/routes/webhook.routes.ts:10-43` | Does Stripe signature verification receive the exact raw body? |
| 4 | `apps/api/src/services/order.service.ts:52-92` | Are side effects idempotent after webhook retries? |
| 5 | `apps/api/src/middleware/auth.ts:25-48` | Is resource-specific permission applied to every event-scoped mutation? |
| 6 | `apps/web/src/lib/api-client.ts:18-56` | Is token refresh safe for concurrent requests and SSR/client boundaries? |
| 7 | `apps/api/src/jobs/expire-pending-orders.ts:12-27` | Are repeated jobs idempotent and observable enough? |
| 8 | `apps/api/prisma/schema.prisma:140-193` | Are inventory and order status states expressive enough for refunds, promos, and seat purchases? |
| 9 | `apps/api/src/config.ts:4-20` | Are dev defaults acceptable, and how are production secrets enforced? |
| 10 | `apps/web/src/app/organizer/events/new/page.tsx:48-52` | Is the form connected to persistence or just logging? |

## Drill

Pick one proposed change: "Add attendee names during checkout." Write down:

- UI files likely touched.
- Shared schema changes.
- API route/service changes.
- Prisma fields already available.
- Tests required.
- One migration risk.

Self-grade:

- Basic: names 2 files.
- Solid: traces UI, API, service, DB.
- Strong: identifies validation, authorization, transaction, and rollback implications.
