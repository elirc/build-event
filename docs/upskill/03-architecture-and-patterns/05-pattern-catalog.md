# 05 Pattern Catalog

## Pattern: Composition Root

**Problem it solves:** Centralizes app assembly so routes can assume plugins exist.
**General shape:** Build app, register middleware/plugins, register routes, install error handler.
**Real example:** `apps/api/src/server.ts:20-49`
**Second example:** Next root layout composes providers/nav at `apps/web/src/app/layout.tsx:1-38`.
**Why this implementation works:** Fastify plugins are registered before routes at `apps/api/src/server.ts:32-46`.
**Failure modes:** Route loads before plugin decoration; hard-to-test global state.
**Use it when:** Starting or testing the whole app.
**Avoid it when:** Writing domain logic.
**Drill:** Add a health route on paper. Where should it register?

## Pattern: Shared Runtime Schema

**Problem it solves:** Keeps frontend and backend request contracts aligned.
**General shape:** Zod schema in shared package, infer TypeScript type, parse at boundaries.
**Real example:** `packages/shared/src/schemas/event.schemas.ts:29-71`
**Second example:** `packages/shared/src/schemas/order.schemas.ts:3-17`
**Why this implementation works:** API create route parses the same schema that the form resolver imports.
**Failure modes:** Domain invariants still need service checks; UI input formats may drift.
**Use it when:** Data crosses trust boundaries.
**Avoid it when:** Rule requires database lookup or resource ownership.
**Drill:** Find one invariant not expressible by a single Zod object.

## Pattern: Route Delegates To Service

**Problem it solves:** Keeps transport code thin and business logic testable.
**General shape:** Route parses/authenticates, calls service, returns response.
**Real example:** `apps/api/src/routes/order.routes.ts:13-21`
**Second example:** `apps/api/src/routes/event.routes.ts:37-44`
**Why this implementation works:** Reservation complexity lives in `apps/api/src/services/reservation.service.ts:16-158`.
**Failure modes:** Route accumulates logic; service depends on Fastify request.
**Use it when:** Logic spans validation, persistence, and side effects.
**Avoid it when:** A trivial read can be safely handled in repository.
**Drill:** Move seat hold route logic into a dedicated route/service boundary on paper.

## Pattern: Repository Query Helper

**Problem it solves:** Encapsulates Prisma query shape and includes.
**General shape:** Function receives typed params, builds `where`, returns selected graph.
**Real example:** `apps/api/src/repositories/event.repository.ts:45-85`
**Second example:** `apps/api/src/repositories/user.repository.ts:1-33`
**Why this implementation works:** Event list query owns filters and pagination.
**Failure modes:** Repository starts enforcing business rules; query shape becomes UI-specific.
**Use it when:** Multiple services need same query or include shape.
**Avoid it when:** Logic needs transaction context and explicit side effects.
**Drill:** Identify one service query that could become a repository method.

## Pattern: Service-Level Invariant

**Problem it solves:** Enforces rules that require aggregate context or domain meaning.
**General shape:** Validate after schema parse, before persistence.
**Real example:** Capacity and sales windows in `apps/api/src/services/event.service.ts:25-40`
**Second example:** Reservation sales/quantity checks in `apps/api/src/services/reservation.service.ts:64-86`
**Why this implementation works:** Rules are close to state changes.
**Failure modes:** Duplicated in UI only; skipped by background process.
**Use it when:** Rule protects money, inventory, permissions, or state transitions.
**Avoid it when:** A simple shape rule belongs in Zod.
**Drill:** Write a new invariant for online events.

## Pattern: Optimistic Locking

**Problem it solves:** Prevents lost updates under concurrent inventory changes.
**General shape:** Read version, update only where version matches, retry on conflict.
**Real example:** `apps/api/src/services/reservation.service.ts:88-96`
**Second example:** No second full example found.
**Why this implementation works:** `updateMany` returns count, so the service can detect conflict.
**Failure modes:** Missing retry, too many retries, no load tests, inconsistent related counters.
**Use it when:** Conflicts are expected but short-lived.
**Avoid it when:** Operations require long critical sections or external side effects inside lock.
**Drill:** Explain why `version` increments on release too.

## Pattern: Transaction Boundary

**Problem it solves:** Keeps multi-row state changes atomic.
**General shape:** Use Prisma `$transaction` for all state that must commit together.
**Real example:** `apps/api/src/services/reservation.service.ts:52-132`
**Second example:** `apps/api/src/services/order.service.ts:52-89`
**Why this implementation works:** Inventory counters and order/ticket rows move together.
**Failure modes:** Slow side effects inside transaction; hidden reads outside transaction.
**Use it when:** Partial commit would corrupt business state.
**Avoid it when:** Work can be retried independently after commit.
**Drill:** Decide whether QR generation belongs inside the transaction.

## Pattern: Post-Transaction Side Effect

**Problem it solves:** Avoids holding DB transactions open for slow non-critical work.
**General shape:** Commit durable state, then perform side effect.
**Real example:** QR generation in `apps/api/src/services/order.service.ts:91-92`
**Second example:** Stripe refund would be a future example; not implemented.
**Why this implementation works:** Ticket rows exist before QR generation starts.
**Failure modes:** Side effect failure needs retry/visibility.
**Use it when:** Durable state can be source of truth.
**Avoid it when:** Side effect must happen atomically with DB change.
**Drill:** Design a `qr-generation` job.

## Pattern: Resource-Specific Authorization

**Problem it solves:** Prevents users with a general role from accessing another organizer's event.
**General shape:** Load resource, check owner, check membership/permission.
**Real example:** `apps/api/src/middleware/auth.ts:25-48`
**Second example:** Order owner checks in `apps/api/src/services/order.service.ts:17-18`
**Why this implementation works:** It ties permission to the event organizer.
**Failure modes:** New route forgets middleware; params use `slug` instead of `eventId`.
**Use it when:** Access depends on a specific resource.
**Avoid it when:** Data is intentionally public.
**Drill:** Review all mutation routes and mark their permission boundary.

## Pattern: Error Translation

**Problem it solves:** Converts internal exceptions to consistent HTTP responses.
**General shape:** Throw typed error, global handler maps it.
**Real example:** `apps/api/src/middleware/error-handler.ts:5-24`
**Second example:** Web API client maps non-OK response to `ApiError` at `apps/web/src/lib/api-client.ts:36-39`.
**Why this implementation works:** Services do not need Fastify reply objects.
**Failure modes:** Returning error objects with 200; leaking internals.
**Use it when:** Boundary should produce stable client behavior.
**Avoid it when:** Caller needs domain result object, as scanner service does.
**Drill:** Improve missing refresh token behavior without breaking clients.

## Pattern: Signed Capability Token

**Problem it solves:** Makes QR payload tamper-evident.
**General shape:** Sign small payload with server secret; verify on scan.
**Real example:** `packages/ticket-renderer/src/qr.ts:10-31`
**Second example:** JWT auth tokens in `apps/api/src/utils/tokens.ts:14-28`
**Why this implementation works:** Scanner rejects invalid signatures before DB trust.
**Failure modes:** Secret reuse, long payloads, no revocation check, logging tokens.
**Use it when:** Offline-ish credential needs integrity.
**Avoid it when:** Payload requires confidentiality.
**Drill:** Explain why ticket status still needs DB lookup.

## Pattern: Defense-In-Depth Check

**Problem it solves:** Protects against one control failing.
**General shape:** Verify signature, then verify database code/status.
**Real example:** `apps/api/src/services/checkin.service.ts:7-22`
**Second example:** Checkout validates order owner and status at `apps/api/src/services/order.service.ts:17-22`.
**Why this implementation works:** A signed payload must also match current ticket row.
**Failure modes:** Checks split across layers without tests.
**Use it when:** Fraud/security risk is material.
**Avoid it when:** Duplicate check creates inconsistent behavior.
**Drill:** Add a condition for event mismatch using `payload.eid`.

## Pattern: Bulk Update With Count

**Problem it solves:** Atomically attempts many state changes and detects partial success.
**General shape:** `updateMany` with restrictive where, compare count to requested count.
**Real example:** `apps/api/src/services/seating.service.ts:25-34`
**Second example:** Optimistic lock update in `apps/api/src/services/reservation.service.ts:88-96`
**Why this implementation works:** It does not hold seats unless all requested seats were available.
**Failure modes:** Rollback query too broad; no transaction around rollback.
**Use it when:** All-or-nothing condition can be expressed in a single query.
**Avoid it when:** Each item needs different validation or side effect.
**Drill:** Explain how partial seat holds are rolled back.

## Pattern: Repeatable Worker

**Problem it solves:** Cleans up state after timeouts.
**General shape:** Queue repeatable job, worker scans bounded batch, calls idempotent service.
**Real example:** `apps/api/src/jobs/expire-pending-orders.ts:10-27`
**Second example:** `apps/api/src/jobs/release-seat-holds.ts:9-23`
**Why this implementation works:** Expiry is not tied to user request lifecycle.
**Failure modes:** Worker not started, duplicate schedules, no monitoring.
**Use it when:** Work can happen eventually.
**Avoid it when:** User needs synchronous confirmation.
**Drill:** Add logging and metrics points.

## Pattern: Demo Fallback

**Problem it solves:** Keeps UI explorable when backend is not running.
**General shape:** Catch fetch failure and return local demo data.
**Real example:** `apps/web/src/app/page.tsx:23-33`
**Second example:** `apps/web/src/app/events/[slug]/page.tsx:46-68`
**Why this implementation works:** Learners can see pages without DB setup.
**Failure modes:** Hides real outages; tests may pass against fake data.
**Use it when:** Building portfolio/demo scaffold.
**Avoid it when:** Production user should see error/retry state.
**Drill:** Design a feature flag to disable demo fallback in production.

## Pattern: Local Form Aggregate

**Problem it solves:** Lets a complex form manage nested arrays before submit.
**General shape:** React Hook Form context plus field arrays.
**Real example:** `apps/web/src/app/organizer/events/new/page.tsx:47-97`
**Second example:** `apps/web/src/components/forms/TicketTierEditor.tsx:6-91`
**Why this implementation works:** Tier fields stay indexed and registered.
**Failure modes:** Date value format mismatch; local validation not synced to API errors.
**Use it when:** Form has dynamic nested rows.
**Avoid it when:** Simple form can use local state.
**Drill:** Add schedule-item editor design.

## Pattern: Capability-Oriented Package Export

**Problem it solves:** Gives other packages a small stable API.
**General shape:** Export only main functions/types.
**Real example:** `packages/ticket-renderer/src/index.ts:1`
**Second example:** `packages/shared/src/index.ts:1-7`
**Why this implementation works:** Consumers do not depend on file layout.
**Failure modes:** Exporting internals freezes implementation choices.
**Use it when:** Workspace package is reused by apps.
**Avoid it when:** Code is only local to one app.
**Drill:** Decide whether to export a PDF ticket renderer in the same package.
