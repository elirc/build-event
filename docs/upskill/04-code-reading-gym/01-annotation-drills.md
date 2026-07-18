# 01 Annotation Drills

For each excerpt, annotate:

- Inputs.
- Outputs.
- Dependencies.
- Invariants.
- Side effects.
- Failure modes.
- Tests you would add.

Self-grading for every drill:

- Basic: identifies inputs and outputs.
- Solid: names invariants and side effects.
- Strong: names failure modes, missing tests, and blast radius.

## Drill 1: Reservation Guard

Anchor: `apps/api/src/services/reservation.service.ts:16-30`

Prompt: Explain why an existing pending order blocks a new reservation.

Strong answer includes: one checkout per user/event, `expiresAt > now`, conflict status `409`, and UX reason.

## Drill 2: Optimistic Lock

Anchor: `apps/api/src/services/reservation.service.ts:88-96`

Prompt: Annotate how `version` prevents lost updates.

Strong answer includes: read version, conditional update, `count === 0`, retry loop at `apps/api/src/services/reservation.service.ts:32-44`.

## Drill 3: Order Completion Transaction

Anchor: `apps/api/src/services/order.service.ts:52-89`

Prompt: Identify what must commit atomically.

Strong answer includes: order status, tier counters, ticket creation, no QR generation inside transaction.

## Drill 4: QR Signing

Anchor: `packages/ticket-renderer/src/qr.ts:10-31`

Prompt: Explain what the signature proves and what it does not prove.

Strong answer includes: integrity, not confidentiality; DB status still needed; secret rotation is a future concern.

## Drill 5: Check-In Service

Anchor: `apps/api/src/services/checkin.service.ts:7-58`

Prompt: Annotate every exit path.

Strong answer includes: invalid QR, ticket not found, code mismatch, already checked in, invalid status, successful update.

## Drill 6: Event Creation Validation

Anchor: `packages/shared/src/schemas/event.schemas.ts:29-59` and `apps/api/src/services/event.service.ts:25-40`

Prompt: Separate shape validation from business validation.

Strong answer includes: schema validates strings/dates/cross-field online URL; service validates aggregate capacity and sales end before start.

## Drill 7: Resource Authorization

Anchor: `apps/api/src/middleware/auth.ts:25-48`

Prompt: Explain how organizer ownership differs from team permission.

Strong answer includes: event lookup, owner shortcut, team membership lookup, separate edit/scan flags.

## Drill 8: Seat Hold

Anchor: `apps/api/src/services/seating.service.ts:23-47`

Prompt: Explain all-or-nothing seat holding.

Strong answer includes: restrictive `updateMany`, count comparison, rollback query, failed seat lookup.

## Drill 9: Scanner Effect

Anchor: `apps/web/src/app/scan/[eventId]/page.tsx:30-75`

Prompt: Annotate lifecycle and cleanup.

Strong answer includes: dynamic import, mount guard, scanner pause/resume, result state, cleanup.

## Drill 10: API Client Refresh

Anchor: `apps/web/src/lib/api-client.ts:18-56`

Prompt: Explain how 401 refresh works and where it can fail.

Strong answer includes: recursive retry after refresh, in-memory token, cookie refresh endpoint, concurrent 401 risk.

## Drill 11: Worker Expiry

Anchor: `apps/api/src/jobs/expire-pending-orders.ts:12-27`

Prompt: Identify idempotency and batch-size concerns.

Strong answer includes: repeated job, query for expired pending only, `take: 100`, service release no-ops if not pending.

## Drill 12: Frontend Event Normalization

Anchor: `apps/web/src/app/events/[slug]/page.tsx:146-163`

Prompt: Annotate what shape conversion happens and why the cast deserves caution.

Strong answer includes: enum casing, price conversion, optional organizer fields, missing runtime validation.
