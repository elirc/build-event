# 05 Key Flows

## Flow: Event Discovery

**Why this flow matters:** This is the first user-facing path. It teaches server-rendered fetching, public route validation, repository queries, and UI normalization.

**Open these files first:**

- `apps/web/src/app/page.tsx:23-33` - page-level data fetch and demo fallback.
- `apps/api/src/routes/event.routes.ts:13-16` - public route.
- `packages/shared/src/schemas/event.schemas.ts:61-68` - query contract.
- `apps/api/src/repositories/event.repository.ts:45-85` - search query and pagination.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Next page | `apps/web/src/app/page.tsx:23-33` | Fetches `/events`; falls back to demo events on error. | `{ items }` to `EventSummary[]` | Demo fallback can hide API outage. |
| 2 | API route | `apps/api/src/routes/event.routes.ts:13-16` | Parses query and calls service. | query object | No auth required by design. |
| 3 | Shared schema | `packages/shared/src/schemas/event.schemas.ts:61-68` | Validates category, dates, cursor, limit. | Zod parsed query | Date strings are optional and not normalized until service. |
| 4 | Repository | `apps/api/src/repositories/event.repository.ts:57-80` | Filters published future events and includes cheapest tier. | Prisma events | Search is basic `contains`; no ranking. |
| 5 | UI render | `apps/web/src/app/page.tsx:81-85` | Renders `EventCard` list. | `EventSummary` | Normalization casts category at `apps/web/src/app/page.tsx:91-108`. |

**Validation and authorization:** Query validation is Zod-based in `packages/shared/src/schemas/event.schemas.ts:61-68`. There is no authorization; published events are public. The published/future filter lives in repository code at `apps/api/src/repositories/event.repository.ts:57-59`.

**Persistence and side effects:** Read-only Prisma query at `apps/api/src/repositories/event.repository.ts:71-80`. No side effects.

**Tests that cover it:** No direct route/service coverage found. Current test file only checks auth schema behavior in `apps/api/tests/auth-schemas.test.ts:1-16`.

**What juniors usually miss:**

- Demo fallback in `apps/web/src/app/page.tsx:31-32` changes failure visibility.
- The repository owns "future published only" behavior, not the route.

**What seniors notice:**

- API contract is implicit rather than generated.
- Cursor pagination uses `id` cursor while sorting by `startsAt` in `apps/api/src/repositories/event.repository.ts:71-75`; investigate stability for identical dates.

**Drill:** Add a trace row for category filtering. Where is the lowercase frontend value mapped to Prisma enum?

**Self-grade:**

- Basic: names the route and page.
- Solid: explains query validation and repository filter.
- Strong: identifies pagination stability and fallback observability risk.

## Flow: Organizer Creates Event

**Why this flow matters:** This shows shared validation, form state, API auth, and service-level invariants.

**Open these files first:**

- `apps/web/src/app/organizer/events/new/page.tsx:13-39` - form defaults and Zod resolver.
- `apps/web/src/components/forms/TicketTierEditor.tsx:6-91` - dynamic tier fields.
- `packages/shared/src/schemas/event.schemas.ts:14-59` - event and tier schemas.
- `apps/api/src/routes/event.routes.ts:37-44` - authenticated create route.
- `apps/api/src/services/event.service.ts:25-40` - capacity and sales-window checks.
- `apps/api/src/repositories/event.repository.ts:87-122` - persistence.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | UI form | `apps/web/src/app/organizer/events/new/page.tsx:13-39` | Initializes form with `CreateEventInput`. | form state | Submit currently logs only at lines 48-52. |
| 2 | Tier editor | `apps/web/src/components/forms/TicketTierEditor.tsx:6-12` | Watches capacity and tier array. | field array | Date input values are `datetime-local`, while schema expects datetime strings. |
| 3 | Schema | `packages/shared/src/schemas/event.schemas.ts:29-59` | Validates event fields and cross-field rules. | `CreateEventInput` | Client/server timezone conversion needs care. |
| 4 | Route | `apps/api/src/routes/event.routes.ts:37-44` | Requires organizer/admin and parses body. | request body | Depends on access token middleware. |
| 5 | Service | `apps/api/src/services/event.service.ts:25-40` | Checks capacity and tier sales windows. | domain input | Does not validate city/state geocoding. |
| 6 | Repository | `apps/api/src/repositories/event.repository.ts:87-122` | Creates event and nested ticket tiers. | Prisma create | Slug uses random suffix at lines 131-137. |

**Validation and authorization:** Client uses `zodResolver(createEventSchema)` at `apps/web/src/app/organizer/events/new/page.tsx:13-14`; API also parses `createEventSchema` at `apps/api/src/routes/event.routes.ts:41`. Auth requires `authenticate` and organizer/admin role at `apps/api/src/routes/event.routes.ts:37-39`.

**Persistence and side effects:** Event and tiers are created in one Prisma create with nested `ticketTiers.create` at `apps/api/src/repositories/event.repository.ts:89-122`.

**Tests that cover it:** No direct tests found.

**What juniors usually miss:**

- Shared schema validation is not enough; service checks total tier capacity at `apps/api/src/services/event.service.ts:25-32`.
- The current web form is not wired to the API.

**What seniors notice:**

- Date formatting mismatch between `datetime-local` inputs and `z.string().datetime()` deserves a test.
- Slug uniqueness relies on random suffix; collision is unlikely but not impossible.

**Drill:** Design the missing submit call. Which endpoint, auth state, error display, and tests are required?

**Self-grade:**

- Basic: identifies the form and route.
- Solid: separates schema validation from service invariants.
- Strong: catches date serialization and auth-token wiring.

## Flow: Ticket Reservation

**Why this flow matters:** This is the highest-risk business invariant: do not oversell.

**Open these files first:**

- `apps/api/src/routes/order.routes.ts:13-21` - reserve route.
- `packages/shared/src/schemas/order.schemas.ts:3-17` - reserve payload.
- `apps/api/src/services/reservation.service.ts:16-44` - pending checkout and retry.
- `apps/api/src/services/reservation.service.ts:52-132` - transaction and optimistic locking.
- `apps/api/prisma/schema.prisma:140-164` - inventory counters and version.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Route | `apps/api/src/routes/order.routes.ts:13-21` | Authenticates, parses body, calls reservation service. | `{ eventId, items[] }` | Auth token required. |
| 2 | Service guard | `apps/api/src/services/reservation.service.ts:16-30` | Rejects existing active pending checkout. | order lookup | One pending order per user/event. |
| 3 | Retry loop | `apps/api/src/services/reservation.service.ts:32-44` | Retries optimistic lock conflicts with jitter. | attempts | Needs load tests. |
| 4 | Transaction | `apps/api/src/services/reservation.service.ts:52-63` | Starts serializable transaction and iterates items. | transaction client | Multi-tier order locks item by item. |
| 5 | Validation | `apps/api/src/services/reservation.service.ts:64-86` | Checks tier, event, sales window, quantity, availability. | tier row | Time-sensitive logic. |
| 6 | Optimistic lock | `apps/api/src/services/reservation.service.ts:88-96` | Updates `reservedCount` only if version matches. | updateMany count | Must retry on `count === 0`. |
| 7 | Order create | `apps/api/src/services/reservation.service.ts:108-129` | Creates `PENDING` order and items. | order + items | `generateOrderNumber` can be a concurrency risk. |

**Validation and authorization:** Auth happens in route preHandler at `apps/api/src/routes/order.routes.ts:13`. Payload validation is `reserveTicketsSchema` at `packages/shared/src/schemas/order.schemas.ts:3-17`. Domain validation happens in `apps/api/src/services/reservation.service.ts:64-86`.

**Persistence and side effects:** Reservation changes `TicketTier.reservedCount` and creates `Order`/`OrderItem` inside a serializable transaction at `apps/api/src/services/reservation.service.ts:52-132`.

**Tests that cover it:** No direct reservation tests found.

**What juniors usually miss:**

- Availability is `totalCapacity - soldCount - reservedCount`, not just `soldCount`.
- `updateMany` is used because Prisma `update` does not naturally express "where version matches" with a count response.

**What seniors notice:**

- Need high-contention integration or load tests.
- `generateOrderNumber` uses count in `apps/api/src/services/order-number.ts:4-8`; investigate duplicate risk under concurrent transactions.

**Drill:** Write a test plan for two users reserving the last ticket simultaneously.

**Self-grade:**

- Basic: names the optimistic lock.
- Solid: explains version mismatch and retry.
- Strong: proposes a deterministic concurrency test and discusses order-number collision.

## Flow: Checkout Completion And QR Issuance

**Why this flow matters:** It converts temporary inventory into sold tickets and generates credentials.

**Open these files first:**

- `apps/api/src/routes/order.routes.ts:23-26` - checkout endpoint.
- `apps/api/src/services/order.service.ts:11-49` - free order or Stripe PaymentIntent.
- `apps/api/src/routes/webhook.routes.ts:29-40` - webhook completion/cancellation.
- `apps/api/src/services/order.service.ts:52-92` - order completion and QR generation.
- `packages/ticket-renderer/src/qr.ts:10-48` - QR signing and image generation.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Checkout route | `apps/api/src/routes/order.routes.ts:23-26` | Authenticated user starts checkout. | order id | IDOR checked in service. |
| 2 | Service | `apps/api/src/services/order.service.ts:12-22` | Loads order and validates owner/status/expiry. | order | Good owner check. |
| 3 | Stripe | `apps/api/src/services/order.service.ts:29-49` | Retrieves or creates PaymentIntent. | client secret | Stripe credentials required. |
| 4 | Webhook | `apps/api/src/routes/webhook.routes.ts:29-40` | Completes or releases based on event type. | Stripe event | Raw body verification needs investigation. |
| 5 | Transaction | `apps/api/src/services/order.service.ts:52-89` | Marks order completed, moves reserved to sold, creates tickets. | order, items, tickets | Must be idempotent under webhook retries. |
| 6 | QR side effect | `apps/api/src/services/order.service.ts:91-92` | Generates/stores QR after transaction. | tickets | If QR generation fails, tickets exist without QR. |

**Validation and authorization:** Owner and status checks are in `apps/api/src/services/order.service.ts:17-22`. Webhook signature handling is attempted in `apps/api/src/routes/webhook.routes.ts:10-27`.

**Persistence and side effects:** Transaction updates order, tier counters, and tickets at `apps/api/src/services/order.service.ts:52-89`. QR generation happens after transaction at `apps/api/src/services/order.service.ts:91-92`.

**Tests that cover it:** No direct checkout/webhook/order-completion tests found.

**What juniors usually miss:**

- QR generation is not the source of truth; the ticket row is.
- Stripe webhooks may retry, so completion must be idempotent.

**What seniors notice:**

- Webhook raw body may not be preserved by Fastify without a dedicated raw-body parser.
- QR side effects could be retried via a job instead of inline after transaction.

**Drill:** Write a failure matrix: payment succeeds, DB transaction succeeds, QR generation fails. What does the user see? What should ops see?

**Self-grade:**

- Basic: names checkout and webhook files.
- Solid: separates payment side effect from ticket persistence.
- Strong: reasons about idempotency and retry strategy.

## Flow: QR Check-In

**Why this flow matters:** This is a security-sensitive event-door workflow with high latency sensitivity.

**Open these files first:**

- `apps/web/src/app/scan/[eventId]/page.tsx:30-75` - scanner lifecycle and API call.
- `apps/api/src/routes/checkin.routes.ts:1-35` - event check-in route and stats.
- `apps/api/src/middleware/auth.ts:25-48` - event-specific scan permission.
- `apps/api/src/services/checkin.service.ts:7-58` - QR verification and ticket status transition.
- `packages/ticket-renderer/src/qr.ts:26-31` - QR verification.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Scanner UI | `apps/web/src/app/scan/[eventId]/page.tsx:33-49` | Dynamically imports scanner and starts camera UI. | decoded QR string | Camera permissions and mobile browser differences. |
| 2 | API client | `apps/web/src/app/scan/[eventId]/page.tsx:50-56` | POSTs `qrToken` to event check-in route. | `{ qrToken }` | Token must not be logged broadly. |
| 3 | Authorization | `apps/api/src/middleware/auth.ts:25-48` | Confirms organizer or team member can scan. | event id + user id | Route must always include `eventId`. |
| 4 | QR verify | `apps/api/src/services/checkin.service.ts:7-22` | Verifies signature and ticket code. | QR payload | Defense-in-depth check on code. |
| 5 | State transition | `apps/api/src/services/checkin.service.ts:24-48` | Rejects already checked-in or invalid status; updates valid ticket. | ticket row | Race possible if two scanners scan same QR simultaneously. |
| 6 | UI feedback | `apps/web/src/app/scan/[eventId]/page.tsx:57-65` | Shows result and resumes scanning. | result state | Good UX; needs network retry testing. |

**Validation and authorization:** Route requires `authenticate` and `requireEventAccess('scan')` in `apps/api/src/routes/checkin.routes.ts:8-11`. Service validates QR signature and ticket code in `apps/api/src/services/checkin.service.ts:7-22`.

**Persistence and side effects:** Updates ticket status in `apps/api/src/services/checkin.service.ts:41-48`. No event bus or dashboard side effect exists yet.

**Tests that cover it:** No direct check-in tests found.

**What juniors usually miss:**

- Authorization is route-level; service assumes staff is already allowed.
- Already-checked-in returns a useful non-success object rather than throwing.

**What seniors notice:**

- The update is not conditional on `status: VALID`; simultaneous scans could both read valid before update. Investigate with a transaction or conditional update.

**Drill:** Design a test for duplicate simultaneous scans.

**Self-grade:**

- Basic: explains QR decode then POST.
- Solid: identifies route-level authorization.
- Strong: catches concurrent double-scan risk.

## Flow: Seat Hold

**Why this flow matters:** Reserved seating has different consistency needs from general admission.

**Open these files first:**

- `apps/api/src/routes/order.routes.ts:48-62` - seat hold route.
- `apps/api/src/services/seating.service.ts:23-47` - bulk hold and rollback.
- `apps/api/prisma/schema.prisma:259-322` - seating models and seat status.
- `apps/api/src/jobs/release-seat-holds.ts:9-23` - expiration worker.
- `apps/web/src/components/events/SeatingChart.tsx:1-122` - SVG seat selector.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | UI | `apps/web/src/components/events/SeatingChart.tsx:15-36` | Tracks selected seats in local state. | `Set<string>` | Component is not wired to API in event page yet. |
| 2 | Route | `apps/api/src/routes/order.routes.ts:48-62` | Authenticated hold request validates seat ids. | `{ eventId, seatIds }` | Route lives in order routes, not seating routes. |
| 3 | Service | `apps/api/src/services/seating.service.ts:23-34` | Bulk updates only available seats for event. | update count | Partial success must roll back. |
| 4 | Rollback | `apps/api/src/services/seating.service.ts:36-46` | Releases seats held by user and reports failures. | failed ids | Race conditions need integration tests. |
| 5 | Worker | `apps/api/src/jobs/release-seat-holds.ts:14-23` | Releases expired held seats. | updateMany | Requires worker process to be running. |

**Validation and authorization:** Route requires `authenticate` in `apps/api/src/routes/order.routes.ts:48`; no organizer-specific access is needed because attendees hold seats.

**Persistence and side effects:** Seat row status/held fields update in `apps/api/src/services/seating.service.ts:25-32`.

**Tests that cover it:** No direct tests found.

**What juniors usually miss:**

- `updateMany` count is the success signal.
- Partial hold rollback is explicit.

**What seniors notice:**

- Seat holds and tier reservations are separate flows; a full reserved-seat checkout needs to make them consistent.

**Drill:** Sketch how seat holds should convert to sold seats when order completes.

**Self-grade:**

- Basic: identifies status field.
- Solid: explains rollback.
- Strong: connects seat state to order/ticket issuance.

## Flow: Waitlist Offer

**Why this flow matters:** Waitlists teach queues, ordering, notification timing, and eventual consistency.

**Open these files first:**

- `apps/api/src/routes/waitlist.routes.ts:1-17` - join endpoint.
- `apps/api/src/services/waitlist.service.ts:8-49` - join and offer logic.
- `apps/api/prisma/schema.prisma:324-351` - waitlist model.
- `packages/shared/src/constants/limits.ts:1-5` - offer duration constant.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Route | `apps/api/src/routes/waitlist.routes.ts:9-16` | Authenticated user joins by tier id. | `{ tierId }` | No event-level UI shown yet. |
| 2 | Service | `apps/api/src/services/waitlist.service.ts:8-13` | Rejects missing tier or available tickets. | tier row | Race possible between availability check and create. |
| 3 | Position | `apps/api/src/services/waitlist.service.ts:15-25` | Finds last position and creates next position. | position int | Concurrency can duplicate intended positions unless protected. |
| 4 | Offer | `apps/api/src/services/waitlist.service.ts:31-48` | Updates first waiting entries to offered. | entries | Notification service is not implemented. |

**Validation and authorization:** Route validates `tierId` with local Zod in `apps/api/src/routes/waitlist.routes.ts:10`.

**Persistence and side effects:** Creates and updates `Waitlist` rows. No real email/push side effect yet.

**Tests that cover it:** No direct tests found.

**What juniors usually miss:**

- `@@unique([tierId, userId])` in `apps/api/prisma/schema.prisma:340` enforces one entry per user per tier.

**What seniors notice:**

- Position assignment is not transactionally protected.
- Offers should likely be job-driven and idempotent.

**Drill:** Propose a transaction or database constraint strategy for position assignment.

**Self-grade:**

- Basic: identifies waitlist model.
- Solid: traces join logic.
- Strong: discusses concurrent joins and notification reliability.

## Verification Notes

- Files inspected: route files, services, shared schemas, Prisma schema, UI routes/components, jobs, tests.
- Uncertainties: no real database integration tests were inspected; no running Stripe webhook was tested; no browser screenshot verification was possible in this session.
