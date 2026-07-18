# 03 Senior Build Projects

## Project 1: Production-Grade Reservation Engine

**Problem:** Core reservation logic lacks high-contention tests and observability.
**Product value:** Prevent oversell during onsales.
**Design checklist:** invariants, concurrency model, retry policy, error codes.
**Likely files:** `apps/api/src/services/reservation.service.ts`, tests, schema.
**Migration plan:** add tests first, then improve order-number generation if needed.
**Test plan:** concurrent reservations, release, completion, conflict.
**Security plan:** ensure owner and event checks remain.
**Performance plan:** k6 load profile.
**Rollout/rollback:** deploy behind existing API contract; rollback service implementation only.
**Open questions:** Is serializable isolation necessary with version lock?
**Stretch:** add metrics.

## Project 2: Webhook And Payment Reliability

Problem: Stripe webhook raw-body and idempotency need hardening.
Likely files: `apps/api/src/routes/webhook.routes.ts`, `apps/api/src/services/order.service.ts`.
Migration: raw-body parser, webhook event audit table, duplicate handling.
Tests: valid signature, invalid signature, duplicate succeeded event, canceled event.
Security: verify exact raw payload, do not log payment details.
Performance: webhook p95 latency.
Rollback: keep old route disabled by config until verified.

## Project 3: Seat-Aware Checkout

Problem: Seat holds and order reservations are separate.
Product value: reserved seating events can sell exact seats.
Likely files: seating service, reservation service, order completion, schema if needed, seating UI.
Migration: add seat ids to reserve payload, validate category/tier mapping, mark seats sold on completion.
Tests: hold, reserve, complete, expire, refund future path.
Security: user can only reserve held seats they own.
Rollback: keep GA path unchanged.

## Project 4: Notification Outbox

Problem: Waitlist offers update DB but do not reliably notify users.
Product value: waitlist becomes real.
Likely files: Prisma schema, waitlist service, new worker, notification adapter.
Migration: add outbox table, write rows transactionally, process asynchronously.
Tests: outbox creation, worker retry, idempotency.
Security: avoid leaking recipient emails in logs.
Rollback: disable worker while preserving rows.

## Project 5: API Test Harness

Problem: Most behavior lacks tests.
Product value: safer contributions.
Likely files: `apps/api/tests`, test setup utilities.
Migration: create app factory helpers, test DB cleanup, mocked Stripe.
Tests: route, service, worker.
Security: permission failure fixtures.
Performance: keep tests parallel-safe.
Rollback: add harness without converting all tests at once.

## Project 6: Observability Baseline

Problem: Logs exist but flows lack structured signals.
Product value: faster incident response.
Likely files: server, services, workers, docs.
Migration: add request-scoped fields, reservation/order/check-in logs, health route.
Tests: smoke tests, not too many log assertions.
Security: avoid logging tokens or payment secrets.
Rollout: dashboard after logs ship.

## Project 7: Public API Contract And SDK

Problem: API contract is implicit.
Product value: frontend and external clients can integrate safely.
Likely files: shared schemas, route docs, generated OpenAPI, optional client.
Migration: document current routes, add contract tests, generate later.
Tests: schema snapshots and route responses.
Risk: locking unstable APIs too early.
Rollback: mark experimental endpoints.
