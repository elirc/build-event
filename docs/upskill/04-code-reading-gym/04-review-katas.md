# 04 Review Katas

## Kata 1: Add Reserve Button Wiring

**Author intent:** Create an order from `TicketSelector`.
**Fake diff summary:**

- Adds `fetch('/orders/reserve')` directly in `TicketSelector`.
- Uses event slug instead of event id.
- Displays alert on error.

**Files this resembles:** `apps/web/src/components/events/TicketSelector.tsx:8-74`, `apps/api/src/routes/order.routes.ts:13-21`

**Expected findings:**

Blocking:

- Missing auth/token handling.
- Reserve endpoint requires `eventId`, not slug.
- No structured error display.

Important:

- API client helper exists at `apps/web/src/lib/api-client.ts:18-43`.

Optional:

- Consider mutation loading state.

Good review comment:

> This is the right user flow, but the request shape does not match `reserveTicketsSchema` and will fail for slugs. Can we route the event id into the component, use `apiClient`, and render `ApiError.code` for inventory conflicts?

## Kata 2: Simplify Reservation By Removing Version

**Author intent:** Make reservation code shorter.
**Fake diff summary:** Replaces `updateMany({ where: { id, version } })` with `update`.
**Files this resembles:** `apps/api/src/services/reservation.service.ts:88-96`

Expected findings:

Blocking:

- Removes optimistic lock and oversell protection.

Important:

- Needs concurrency test before touching this area.

Optional:

- Add comments explaining invariant.

## Kata 3: Webhook Completion Without Status Guard

**Author intent:** Always complete order when payment succeeds.
**Fake diff summary:** Removes `order.status === 'PENDING'` guard.
**Files this resembles:** `apps/api/src/routes/webhook.routes.ts:29-33`

Blocking: duplicate webhook can issue duplicate tickets or counter updates.
Important: add idempotency tests.
Optional: record webhook event ids.

## Kata 4: Organizer Edit Route With Role Only

**Author intent:** Let organizers edit events.
**Fake diff summary:** Uses `requireRole('ORGANIZER')` but not `requireEventAccess('edit')`.
**Files this resembles:** `apps/api/src/middleware/auth.ts:17-48`

Blocking: organizer A could edit organizer B's event.
Important: route param must include `eventId`.
Optional: document team permissions.

## Kata 5: Generate QR In Transaction

**Author intent:** Ensure every ticket has QR immediately.
**Fake diff summary:** Moves QR generation into `prisma.$transaction`.
**Files this resembles:** `apps/api/src/services/order.service.ts:52-92`

Blocking: slow image work extends transaction time.
Important: use retryable job/outbox.
Optional: return a "QR pending" UI state.

## Kata 6: Add Waitlist Notifications Inline

**Author intent:** Send email when offering waitlist spots.
**Fake diff summary:** Calls email provider inside `for` loop in `offerToNextInLine`.
**Files this resembles:** `apps/api/src/services/waitlist.service.ts:31-49`

Blocking: external email failure leaves mixed DB/email state.
Important: use outbox/job pattern.
Optional: include notification templates.

## Kata 7: Return Raw Prisma User

**Author intent:** Avoid writing serializer.
**Fake diff summary:** Auth service returns full user object.
**Files this resembles:** `apps/api/src/repositories/user.repository.ts:1-9`, `apps/api/src/services/auth.service.ts:29-41`

Blocking: leaks `passwordHash`.
Important: keep sanitizer tested.
Optional: define public user DTO.

## Kata 8: Add Event Search Sorting

**Author intent:** Sort by price.
**Fake diff summary:** Adds optional sort query but no schema update.
**Files this resembles:** `packages/shared/src/schemas/event.schemas.ts:61-68`, `apps/api/src/repositories/event.repository.ts:45-85`

Blocking: unvalidated query branch.
Important: clarify cursor compatibility with sort.
Optional: document accepted sort values.

## Kata 9: Add Secure Cookie Flag Unconditionally

**Author intent:** Harden refresh cookies.
**Fake diff summary:** Sets `secure: true` in all environments.
**Files this resembles:** `apps/api/src/routes/auth.routes.ts:12-16`

Blocking: may break local HTTP refresh unless dev uses HTTPS.
Important: condition on production.
Optional: document cookie policy.

## Kata 10: Replace Demo Fallback With Empty Array

**Author intent:** Avoid fake data.
**Fake diff summary:** Removes demo fallback and returns `[]` on fetch error.
**Files this resembles:** `apps/web/src/app/page.tsx:23-33`

Blocking: not necessarily; depends product goal.
Important: should show explicit error/retry state.
Optional: keep demo only in development.

## Kata 11: Make Seat Hold Route Public

**Author intent:** Let anonymous users pick seats.
**Fake diff summary:** Removes `authenticate` from `/seats/hold`.
**Files this resembles:** `apps/api/src/routes/order.routes.ts:48-62`

Blocking: seat holds need a stable holder identity.
Important: anonymous cart/session design would be needed.
Optional: rate limit by IP/session.

## Kata 12: Add `any` To Silence Type Error

**Author intent:** Fix build quickly.
**Fake diff summary:** Casts API response to `any` in event page.
**Files this resembles:** `apps/web/src/app/events/[slug]/page.tsx:33-65`

Blocking: if it hides contract mismatch.
Important: define local raw type or Zod parser.
Optional: add API contract test.
