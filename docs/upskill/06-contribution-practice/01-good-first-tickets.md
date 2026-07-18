# 01 Good First Tickets

## Ticket 1: Add Valid Attendee Registration Test

**Difficulty:** Easy
**Estimated time:** 30 minutes
**Skills practiced:** Vitest, Zod, reading schemas
**Story:** As a maintainer, I want positive auth schema coverage so validation changes are safer.
**Why this is a good contribution:** It extends the existing test file without product behavior changes.
**Acceptance criteria:**

- [ ] Test valid attendee registration succeeds.
- [ ] Test default or explicit role behavior.

**Read these anchors first:**

- `apps/api/tests/auth-schemas.test.ts:1-16` - existing style.
- `packages/shared/src/schemas/auth.schemas.ts:3-28` - schema.

**Files likely touched:** `apps/api/tests/auth-schemas.test.ts`
**Implementation plan:** Add `it`, call `registerSchema.safeParse`, assert success.
**Illustrative fake-code shape:**

```ts
// Illustrative fake code: adapt to the repo.
const parsed = registerSchema.safeParse(validAttendee);
expect(parsed.success).toBe(true);
```

**What could go wrong:** Future date not relevant; keep fixture minimal.
**Suggested checks:** `npm --workspace @ticketing/api run test`
**Review questions:** Does this test protect meaningful behavior?

## Ticket 2: Add Event Schema Invalid Time Test

**Difficulty:** Easy
**Estimated time:** 45 minutes
**Skills practiced:** Cross-field validation
**Story:** As a maintainer, I want event time rules tested.
**Why useful:** `createEventSchema` has multiple `.refine` rules at `packages/shared/src/schemas/event.schemas.ts:48-59`.
**Acceptance criteria:**

- [ ] End before start fails.
- [ ] Online event without URL fails.

**Read first:** `packages/shared/src/schemas/event.schemas.ts:29-59`
**Files likely touched:** `apps/api/tests/event-schemas.test.ts`
**Plan:** Build valid fixture, override one field per test.
**Fake-code shape:**

```ts
// Illustrative fake code: adapt to the repo.
expect(createEventSchema.safeParse({ ...validEvent, endsAt: beforeStart }).success).toBe(false);
```

**What could go wrong:** Starts must be future.
**Checks:** `npm --workspace @ticketing/api run test`
**Review questions:** Does fixture avoid becoming stale?

## Ticket 3: Document Port Conflict Workaround

**Difficulty:** Easy
**Estimated time:** 20 minutes
**Skills practiced:** Dev docs
**Story:** As a contributor, I want a documented alternate web port.
**Why useful:** Web dev script uses port `3000` in `apps/web/package.json:8`.
**Acceptance criteria:** README or docs mention `npx next dev --port 3002` from `apps/web`.
**Read first:** `README.md:13-35`, `apps/web/package.json:7-13`
**Files likely touched:** `README.md` or `docs/upskill/08-reference/command-cheatsheet.md`
**Plan:** Add a concise note.
**What could go wrong:** Over-documenting one local machine issue.
**Checks:** Markdown review.
**Review questions:** Is the note general enough?

## Ticket 4: Add API Error Code Table To Docs

**Difficulty:** Easy
**Estimated time:** 45 minutes
**Skills practiced:** Error contracts
**Story:** As a frontend engineer, I want known API codes documented.
**Why useful:** Reservation codes are used at `apps/api/src/services/reservation.service.ts:24-29` and `apps/api/src/services/reservation.service.ts:77-85`.
**Acceptance criteria:** Table includes code, status, source, suggested UI behavior.
**Read first:** `apps/api/src/utils/errors.ts:1-11`, `apps/api/src/middleware/error-handler.ts:15-20`
**Files likely touched:** docs only.
**Checks:** Link anchors verified.
**Review questions:** Are codes real, not invented?

## Ticket 5: Add Missing QR Unit Tests

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** Package tests, JWT behavior
**Story:** As a maintainer, I want QR signing and verification tested.
**Why useful:** QR trust boundary is in `packages/ticket-renderer/src/qr.ts:10-31`.
**Acceptance criteria:**

- [ ] Signed payload verifies with same secret.
- [ ] Verification fails with wrong secret.

**Read first:** `packages/ticket-renderer/src/qr.ts:10-31`, `packages/ticket-renderer/package.json:13-18`
**Files likely touched:** new test file and package test script if needed.
**What could go wrong:** QR image generation is slower; test signing first.
**Checks:** package test command.
**Review questions:** Does test avoid snapshotting huge data URLs?

## Ticket 6: Add Event Availability Unit Test

**Difficulty:** Medium
**Estimated time:** 2 hours
**Skills practiced:** Service testing, time control
**Story:** As a buyer, availability labels should be correct.
**Why useful:** Logic lives in `apps/api/src/services/event.service.ts:62-96`.
**Acceptance criteria:** Available, sold out, sales ended, and low inventory labels tested.
**Read first:** `apps/api/src/services/event.service.ts:62-96`
**Files likely touched:** API tests.
**What could go wrong:** Needs Prisma mocking or integration setup.
**Checks:** `npm --workspace @ticketing/api run test`
**Review questions:** Is time deterministic?

## Ticket 7: Add Health Route

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** Fastify route, ops thinking
**Story:** As an operator, I want a basic health endpoint.
**Why useful:** Server composition is clear at `apps/api/src/server.ts:40-48`.
**Acceptance criteria:** `GET /api/v1/health` returns status and timestamp.
**Read first:** `apps/api/src/server.ts:40-48`
**Files likely touched:** new route file, server registration, route test.
**What could go wrong:** Deep DB health check can slow liveness.
**Checks:** API route test, typecheck.
**Review questions:** Is it liveness or readiness?

## Ticket 8: Improve Missing Refresh Token Status

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** HTTP semantics
**Story:** As a client, missing refresh token should be a clear auth failure.
**Why useful:** Current route returns an object at `apps/api/src/routes/auth.routes.ts:31-34`.
**Acceptance criteria:** Decide and document/change to 401 with test.
**Read first:** `apps/api/src/routes/auth.routes.ts:31-34`, `apps/web/src/lib/api-client.ts:30-56`
**Files likely touched:** route and test.
**What could go wrong:** Existing client expectations unknown.
**Checks:** auth route tests.
**Review questions:** Is this a breaking API change?

## Ticket 9: Add Secure Cookie Production Option

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** Security config
**Story:** As an operator, refresh cookies should be secure in production.
**Why useful:** Cookies are set at `apps/api/src/routes/auth.routes.ts:12-16` and `apps/api/src/routes/auth.routes.ts:23-27`.
**Acceptance criteria:** `secure: config.NODE_ENV === 'production'`.
**Read first:** `apps/api/src/config.ts:15-17`
**What could go wrong:** Breaking local HTTP if unconditional.
**Checks:** typecheck, auth tests.
**Review questions:** Does this belong in a helper?

## Ticket 10: Add Order Number Risk Note

**Difficulty:** Easy
**Estimated time:** 30 minutes
**Skills practiced:** Risk documentation
**Story:** As a maintainer, I want known concurrency risks visible.
**Why useful:** `apps/api/src/services/order-number.ts:4-8` uses count.
**Acceptance criteria:** Risk register includes evidence and suggested fix.
**Files likely touched:** `docs/upskill/08-reference/risk-register.md`
**Checks:** docs review.
**Review questions:** Is it labeled as risk, not proven bug?

## Ticket 11: Add Worker Startup Docs

**Difficulty:** Easy
**Estimated time:** 45 minutes
**Skills practiced:** Operations
**Story:** As a deployer, I need to know workers are separate runtime entries.
**Why useful:** Worker code exists in `apps/api/src/jobs/expire-pending-orders.ts:1-27`.
**Acceptance criteria:** README or ops docs mention starting worker modules.
**What could go wrong:** Suggesting a command that does not exist yet.
**Checks:** docs review.
**Review questions:** Is command verified or inferred?

## Ticket 12: Add Event Form API TODO Issue

**Difficulty:** Easy
**Estimated time:** 30 minutes
**Skills practiced:** Issue writing
**Story:** As a contributor, I want incomplete UI behavior tracked.
**Why useful:** Form submit logs values at `apps/web/src/app/organizer/events/new/page.tsx:48-52`.
**Acceptance criteria:** Issue includes acceptance criteria and tests.
**Files touched:** docs/issue template only if repo adds one.
**Review questions:** Is the issue actionable?

## Ticket 13: Add Seat Hold Tests

**Difficulty:** Medium
**Estimated time:** 2-3 hours
**Skills practiced:** Integration testing
**Story:** As a buyer, seat holds should be all-or-nothing.
**Why useful:** Logic at `apps/api/src/services/seating.service.ts:23-47`.
**Acceptance criteria:** success and partial failure rollback tested.
**What could go wrong:** Complex fixture setup for seating graph.
**Checks:** API test.
**Review questions:** Does test assert rollback?

## Ticket 14: Add Check-In Status Tests

**Difficulty:** Medium
**Estimated time:** 2 hours
**Skills practiced:** Security flow testing
**Story:** As event staff, invalid and duplicate scans should be handled predictably.
**Why useful:** Logic at `apps/api/src/services/checkin.service.ts:7-58`.
**Acceptance criteria:** invalid QR, already checked-in, valid check-in.
**What could go wrong:** Need signed QR fixture.
**Checks:** API test.
**Review questions:** Does it test DB state change?

## Ticket 15: Add Next Image Warning Decision

**Difficulty:** Easy
**Estimated time:** 30 minutes
**Skills practiced:** Build hygiene
**Story:** As a maintainer, I want known lint warnings explained or fixed.
**Why useful:** Build emits `<img>` warnings for event and QR images.
**Acceptance criteria:** Either configure `next/image` domains or document why plain img remains.
**Read first:** `apps/web/src/components/events/EventCard.tsx:8-14`, `apps/web/src/app/my-tickets/page.tsx:70-79`
**Checks:** `npm run build`
**Review questions:** Is image optimization worth config complexity?

## Ticket 16: Add Command Cheatsheet Entries For Workers

**Difficulty:** Easy
**Estimated time:** 20 minutes
**Skills practiced:** Docs
**Story:** As a learner, I want all operational commands in one place.
**Why useful:** Worker files exist but no scripts are defined.
**Acceptance criteria:** Mark worker commands as "not yet scripted".
**Checks:** docs review.
**Review questions:** Are unverified commands clearly labeled?

## Ticket 17: Add Event Category Mapping Test

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** Type mapping
**Story:** As a maintainer, lowercase shared category should map to Prisma enum.
**Why useful:** Mapping at `apps/api/src/repositories/event.repository.ts:4-13`.
**Acceptance criteria:** All shared categories covered.
**What could go wrong:** Private map not exported; test through create or refactor carefully.
**Checks:** test/typecheck.
**Review questions:** Does test lock implementation or behavior?

## Ticket 18: Add Scanner Network Error UI Test

**Difficulty:** Medium
**Estimated time:** 2 hours
**Skills practiced:** Client component testing
**Story:** As staff, network failures should show a clear error.
**Why useful:** Catch branch in `apps/web/src/app/scan/[eventId]/page.tsx:59-65`.
**Acceptance criteria:** Simulate failed API client and assert message.
**What could go wrong:** Need to mock `html5-qrcode`.
**Checks:** web test setup.
**Review questions:** Is mocking too brittle?

## Ticket 19: Add Constants Reference Docs

**Difficulty:** Easy
**Estimated time:** 30 minutes
**Skills practiced:** Domain docs
**Story:** As a learner, I want timeout constants explained.
**Why useful:** Constants in `packages/shared/src/constants/limits.ts:1-5`.
**Acceptance criteria:** Table documents each constant and consumer.
**Checks:** docs review.
**Review questions:** Are consumers accurate?

## Ticket 20: Add PR Template

**Difficulty:** Easy
**Estimated time:** 45 minutes
**Skills practiced:** Maintainer workflow
**Story:** As a maintainer, I want consistent PR descriptions.
**Why useful:** CI expects checks at `.github/workflows/ci.yml:48-52`.
**Acceptance criteria:** Template includes summary, tests, risks, screenshots/logs.
**Files likely touched:** `.github/pull_request_template.md`
**Checks:** docs review.
**Review questions:** Does it encourage useful evidence?
