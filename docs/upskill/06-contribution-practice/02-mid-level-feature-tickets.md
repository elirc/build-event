# 02 Mid-Level Feature Tickets

Each ticket crosses layers and requires design notes before implementation.

## Ticket 1: Wire Organizer Event Create Form To API

Scope: `apps/web/src/app/organizer/events/new/page.tsx:48-52`, `apps/api/src/routes/event.routes.ts:37-44`, shared schema.

Design notes required: auth token source, date serialization, API error display, draft vs publish behavior.
Risk: form currently uses `datetime-local` components indirectly while schema expects datetime strings.
Rollback: keep API unchanged; feature can be hidden behind local submit handler.
Tests: form validation, route create happy path, service capacity failure.

## Ticket 2: Add Reservation Mutation To TicketSelector

Scope: `apps/web/src/components/events/TicketSelector.tsx:8-74`, `apps/api/src/routes/order.routes.ts:13-21`.

Design notes: pass `eventId`, handle auth, show inventory conflicts, redirect to checkout.
Risk: duplicate clicks create multiple requests.
Rollback: disable button feature flag.
Tests: UI state, API conflict handling, typecheck.

## Ticket 3: Harden Stripe Webhook Raw Body

Scope: `apps/api/src/routes/webhook.routes.ts:10-27`.

Design notes: Fastify raw-body parser, route isolation, Stripe CLI verification.
Risk: breaking webhook parsing.
Rollback: keep old route behind test branch until verified.
Tests: known signed payload, invalid signature, duplicate event.

## Ticket 4: Make Order Number Generation Concurrency-Safe

Scope: `apps/api/src/services/order-number.ts:1-8`, `apps/api/prisma/schema.prisma:166-193`.

Design notes: database sequence, random suffix, retry on unique violation, or separate counter table.
Risk: migration and customer-visible format.
Rollback: support old and new formats.
Tests: concurrent order creation.

## Ticket 5: Add Conditional Check-In Update

Scope: `apps/api/src/services/checkin.service.ts:24-48`.

Design notes: `updateMany` where `id` and `status: VALID`, then fetch result.
Risk: behavior change for duplicate scans.
Rollback: keep error messages identical.
Tests: parallel duplicate scan.

## Ticket 6: Implement Promo Code Application

Scope: `apps/api/prisma/schema.prisma:353-376`, reservation/order services, checkout UI.

Design notes: when discount is reserved, when `currentUses` increments, idempotency, tier restrictions.
Risk: financial correctness.
Rollback: promo feature flag; avoid modifying existing completed orders.
Tests: valid, expired, max uses, tier mismatch.

## Ticket 7: Seat Selection Checkout

Scope: `apps/web/src/components/events/SeatingChart.tsx:1-122`, `apps/api/src/services/seating.service.ts:23-47`, order completion.

Design notes: seat hold to reservation conversion, seat sold status, ticket `seatId`.
Risk: double-selling seats.
Rollback: keep GA checkout path separate.
Tests: partial hold, expiry, completion.

## Ticket 8: Add Notification Outbox

Scope: waitlist service and new outbox model.

Design notes: outbox table schema, worker, retry count, idempotency key.
Risk: duplicate notifications.
Rollback: do not send externally until worker stable.
Tests: outbox row created, worker sends once.

## Ticket 9: Add API Route Test Harness

Scope: `apps/api/src/server.ts:20-49`, tests folder.

Design notes: test DB strategy, app lifecycle, mocked Stripe.
Risk: slow/flaky tests.
Rollback: keep schema-only tests while harness matures.
Tests: auth route, event route, order route.

## Ticket 10: Add Event Detail Error State

Scope: `apps/web/src/app/events/[slug]/page.tsx:46-68`.

Design notes: dev demo fallback vs production error, notFound behavior, retry UI.
Risk: breaking demo experience.
Rollback: env flag.
Tests: fetch failure behavior.

## Ticket 11: Add Worker Scripts And Supervision Docs

Scope: `apps/api/src/jobs/*.ts`, `apps/api/package.json`.

Design notes: one process per worker or combined worker, logging, graceful shutdown.
Risk: duplicate repeat job registration.
Rollback: docs-only first.
Tests: worker smoke tests.

## Ticket 12: Add Public API Contract Docs

Scope: route files under `apps/api/src/routes`.

Design notes: OpenAPI generation vs hand-written docs; schema source of truth.
Risk: docs drift.
Rollback: generate from schemas later.
Tests: route contract tests.
