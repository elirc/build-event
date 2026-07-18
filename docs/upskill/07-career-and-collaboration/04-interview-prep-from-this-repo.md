# 04 Interview Prep From This Repo

Use this file to turn real codebase work into software engineering interview practice for JavaScript/TypeScript mid-level roles, with senior-level stretch answers.

## How To Practice

For each question:

1. Answer from memory.
2. Re-open the anchor.
3. Improve your answer with exact evidence.
4. Add one tradeoff or failure mode.

## JavaScript And Node Runtime Questions

### Question: Why is QR generation outside the database transaction?

Anchor: `apps/api/src/services/order.service.ts:52-92`

- Junior answer: "Because QR generation is slower."
- Mid-level answer: "The transaction commits order status, counters, and tickets at lines 52-89. QR generation is a side effect at lines 91-92, so the database lock is not held while image work runs."
- Senior answer: "This reduces transaction duration and lock contention, but creates a new reliability obligation: tickets can exist without QR if the side effect fails. I would add a retryable job/outbox and metric for QR generation failures."

### Question: Explain the event loop issue in scanner code.

Anchor: `apps/web/src/app/scan/[eventId]/page.tsx:49-65`

- Junior: "It awaits the API call."
- Mid-level: "The scanner pauses, awaits an async POST, updates state, then resumes after a timeout."
- Senior: "The flow prevents duplicate rapid scans, but error handling and cleanup must handle unmounts. I would verify `scanner.resume()` is safe after route changes and avoid logging QR tokens."

### Question: When should async work be serial vs parallel?

Anchors: `apps/api/src/services/reservation.service.ts:63-106`, `apps/api/src/services/order.service.ts:91-92`

- Junior: "Parallel is faster."
- Mid-level: "Reservation item updates are serial in a transaction because each update validates inventory. QR generation can be parallel because it is post-commit."
- Senior: "Parallelism should match invariants. In a transaction, parallel writes can create lock complexity. For side effects, parallelism needs bounded concurrency and retry visibility."

## TypeScript Questions

### Question: What is the difference between TypeScript types and Zod schemas here?

Anchors: `packages/shared/src/schemas/event.schemas.ts:29-71`, `apps/api/src/routes/event.routes.ts:40-42`

- Junior: "Types help compile."
- Mid-level: "Zod validates runtime input; `CreateEventInput` is inferred for static typing. The route parses untrusted request bodies."
- Senior: "Zod handles shape/cross-field validation, but database-dependent invariants remain in services, such as capacity checks in `apps/api/src/services/event.service.ts:25-40`."

### Question: Where does the repo use a risky cast?

Anchor: `apps/web/src/app/events/[slug]/page.tsx:64-65`, `apps/web/src/app/events/[slug]/page.tsx:152`

- Junior: "It casts category."
- Mid-level: "The page trusts API response shape with local interfaces and casts lowercase category into `EventSummary['category']`."
- Senior: "This is acceptable in a scaffold, but for a public contract I would add response DTO schemas or generated client types so backend response drift fails loudly."

## React And Next Questions

### Question: Which components must be Client Components and why?

Anchors: `apps/web/src/app/events/[slug]/checkout/page.tsx:1-99`, `apps/web/src/app/scan/[eventId]/page.tsx:1-115`

- Junior: "They use hooks."
- Mid-level: "Checkout uses state/effects and Stripe Elements; scanner uses `useEffect`, refs, dynamic import, and browser camera APIs."
- Senior: "Client boundaries should be minimized because they add JS. Server pages can fetch data, but authenticated mutations and camera/payment flows require client runtime."

### Question: How is React Query configured and why?

Anchor: `apps/web/src/app/providers.tsx:7-27`

- Junior: "It wraps the app."
- Mid-level: "It creates one `QueryClient` and sets 30-second stale time, retry 2, refetch on focus."
- Senior: "Refetch on focus makes sense for ticket availability, but server-rendered pages currently fetch outside React Query. A mature app would align cache invalidation across reservation mutations."

## Backend/API Questions

### Question: How does the API prevent overselling?

Anchors: `apps/api/prisma/schema.prisma:140-164`, `apps/api/src/services/reservation.service.ts:77-96`

- Junior: "It checks available tickets."
- Mid-level: "Availability subtracts sold and reserved counters. The update increments `reservedCount` only where `version` matches; if no row updates, it retries."
- Senior: "This is optimistic concurrency with serializable transaction isolation. I would require high-contention tests, examine order number collision risk, and monitor conflict rates."

### Question: Explain resource-specific authorization.

Anchor: `apps/api/src/middleware/auth.ts:25-48`

- Junior: "It checks if you're allowed."
- Mid-level: "It loads the event, lets the organizer through, otherwise checks team membership and scan/edit flags."
- Senior: "This avoids role-only authorization. I would ensure every event-scoped mutation uses this middleware and add route tests for owner, staff, stranger, and missing event."

### Question: What is an IDOR and where does the repo defend against one?

Anchors: `apps/api/src/services/order.service.ts:17-18`, `apps/api/src/routes/order.routes.ts:34-44`

- Junior: "Accessing someone else's order."
- Mid-level: "The service/route checks `order.userId !== request.user.userId` and returns 403."
- Senior: "Every direct id lookup needs an ownership or publication rule. Tests should include two users with separate orders."

## Database And System Design Questions

### Question: Design checkout completion for idempotency.

Anchor: `apps/api/src/services/order.service.ts:52-92`

- Junior: "Check if order is pending."
- Mid-level: "Only complete pending orders; update counters and tickets in one transaction."
- Senior: "Also store processed webhook event IDs or idempotency keys, handle QR side-effect retries, and make counter updates safe on replay."

### Question: What indexes support event discovery?

Anchor: `apps/api/prisma/schema.prisma:100-104`

- Junior: "There are indexes."
- Mid-level: "Organizer, status, startsAt, category, slug are indexed; published future event search benefits from status/startsAt/category."
- Senior: "Text `contains` search may still be slow. Cursor pagination sorted by startsAt but cursoring by id should be reviewed."

### Question: How would you design a notification outbox?

Anchor: `apps/api/src/services/waitlist.service.ts:31-49`

- Junior: "Send email after updating waitlist."
- Mid-level: "Create notification records in the same transaction, then a worker sends them."
- Senior: "Use idempotency keys, retry counts, dead-letter state, recipient privacy, and metrics. This avoids mixed DB/email state."

## Debugging Questions

### Question: A user paid but has no QR code. Where do you look?

Anchors: `apps/api/src/routes/webhook.routes.ts:29-33`, `apps/api/src/services/order.service.ts:52-92`, `packages/ticket-renderer/src/qr.ts:34-48`

- Junior: "Check QR generation."
- Mid-level: "Check order status, tickets created, then QR generation after transaction."
- Senior: "Determine whether payment webhook processed, order completed, tickets created, and QR side effect failed. Add retry job and alert on tickets with null `qrCodeDataUrl`."

### Question: Staff scanner says "not authorized."

Anchors: `apps/api/src/middleware/auth.ts:4-48`, `apps/api/prisma/seed.ts:62-71`

- Junior: "Check login."
- Mid-level: "Check bearer token, event id, organizer team membership, `canScan`."
- Senior: "Separate authentication from authorization and add route tests for staff on correct vs wrong organizer."

## Code Review Questions

### Prompt: A PR removes the `version` field from reservation updates.

Anchor: `apps/api/src/services/reservation.service.ts:88-96`

Expected mid-level response: block until there is another concurrency control mechanism and tests.

Senior response: explain invariant, required proof, load-test plan, and acceptable alternatives.

### Prompt: A PR adds `requireRole('ORGANIZER')` to event edits.

Anchor: `apps/api/src/middleware/auth.ts:17-48`

Expected mid-level response: role check is insufficient; use `requireEventAccess('edit')`.

Senior response: ask for owner/team/stranger tests and consider admin behavior.

## System Design Questions

1. Design high-demand onsale handling for 10,000 buyers.
   - Use anchors: reservation service, tier counters, workers.
   - Senior answer includes queueing, rate limits, idempotency, observability, load tests, and operational rollback.
2. Design reserved seating checkout.
   - Use anchors: seating service, seat schema, reservation/order services.
   - Senior answer includes consistency between seat holds, tier inventory, order completion, and expiry workers.
3. Design refunds and waitlist re-offers.
   - Use anchors: order/ticket statuses, waitlist service, Stripe side effects.
   - Senior answer includes partial refund states, Stripe idempotency, seat release, notification outbox.

## Behavioral Prompts Using This Repo

### "Tell me about a time you improved reliability."

- Junior story: "I added a test for invalid schema input."
- Mid-level story: "I added route/service tests around reservation conflicts."
- Senior story: "I identified webhook idempotency and QR side-effect gaps, wrote an RFC, added tests, staged migration, and added observability."

### "Tell me about a code review you gave."

Use review katas from [../../04-code-reading-gym/04-review-katas.md](../04-code-reading-gym/04-review-katas.md). A strong story explains the risk, cites code, offers a path, and stays respectful.

### "Tell me about a tradeoff."

Use QR generation outside transaction:

- Benefit: shorter transaction.
- Cost: need retry/visibility.
- Mitigation: outbox/job and metric.

## Practice Circuit

1. Explain reservation in 90 seconds.
2. Explain check-in security in 90 seconds.
3. Review a fake PR that weakens authorization.
4. Design one test for webhook idempotency.
5. Describe a senior migration plan for seat-aware checkout.

Self-grade:

- Basic: names files and happy path.
- Solid: names invariants, failure modes, and tests.
- Strong: names tradeoffs, migration strategy, operational signals, and rollback.
