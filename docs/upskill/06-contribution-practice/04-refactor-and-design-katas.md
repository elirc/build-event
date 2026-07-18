# 04 Refactor And Design Katas

## Kata 1: Identify A Boundary Leak

Find a file where one layer knows too much about another. Candidate: `apps/web/src/app/events/[slug]/page.tsx:146-163` normalizes API response manually.

Self-grade: strong answers propose a contract/parser and discuss migration.

## Kata 2: Propose An Outbox Change

Use waitlist offers at `apps/api/src/services/waitlist.service.ts:31-49`.

Deliverable: one-page design with schema, worker, retry, idempotency, and rollback.

## Kata 3: Split A Large Concern

Use `apps/api/src/routes/order.routes.ts:13-63`, which includes reservation, checkout, order read/release, and seat hold.

Deliverable: route ownership proposal.

## Kata 4: Improve Type Safety

Use frontend raw API casts in `apps/web/src/app/events/[slug]/page.tsx:64-65` and `apps/web/src/app/events/[slug]/page.tsx:152`.

Deliverable: Zod parser or shared response DTO design.

## Kata 5: Design A Migration

Add partial refunds. Use `OrderStatus` at `apps/api/prisma/schema.prisma:195-201` and `TicketStatus` at `apps/api/prisma/schema.prisma:251-257`.

Deliverable: migration plan, compatibility notes, tests.

## Kata 6: Reduce N+1 Risk

Audit event detail and seating chart queries. Use `apps/api/src/repositories/event.repository.ts:24-42` and `apps/api/src/services/seating.service.ts:6-20`.

Deliverable: explain current query count and future scaling risk.

## Kata 7: Write An RFC

Topic: "Raw-body safe Stripe webhook processing."

Self-grade: includes problem, constraints, alternatives, migration, tests, rollout.

## Kata 8: Review A Flawed PR

PR summary: "Use `requireRole('ORGANIZER')` for all event edit routes."

Anchor: `apps/api/src/middleware/auth.ts:17-48`.

Expected finding: role is not enough; use resource-specific access.

## Kata 9: Improve Public Contract Boundaries

Map every route response. Decide which should be shared DTOs.

Self-grade: strong answers avoid exposing Prisma model shape directly.

## Kata 10: Worker Reliability Design

Use `apps/api/src/jobs/expire-pending-orders.ts:12-27`.

Deliverable: logging, metrics, duplicate schedule prevention, graceful shutdown.
