# 02 Writing Tests Here

## Current Pattern

Vitest is configured through the API workspace script in `apps/api/package.json:13`. Existing test style is simple `describe/it/expect` in `apps/api/tests/auth-schemas.test.ts:1-16`.

Run:

```bash
npm --workspace @ticketing/api run test
npm run test
```

## Test Recipes

### Recipe 1: Happy Path Schema

Test `registerSchema` accepts attendee data. Anchor: `packages/shared/src/schemas/auth.schemas.ts:3-28`.

Check:

- `safeParse` success.
- default role behavior if omitted.

### Recipe 2: Validation Failure

Existing test checks organizer registration without organization name at `apps/api/tests/auth-schemas.test.ts:4-16`. Add parallel tests for invalid event time using `packages/shared/src/schemas/event.schemas.ts:48-55`.

### Recipe 3: Permission Failure

Build Fastify app and call `POST /events` without token. Expected 401 from `authenticate` at `apps/api/src/middleware/auth.ts:4-15`.

### Recipe 4: Cross-Resource Rejection

Call checkout for another user's order. Expected 403 from `apps/api/src/services/order.service.ts:17-18`.

### Recipe 5: Reservation Conflict

Seed a tier with `totalCapacity: 1`, reserve one, attempt another. Expected `SOLD_OUT`/409 from `apps/api/src/services/reservation.service.ts:77-85`.

### Recipe 6: Async Side Effect

Test `completeOrder` creates tickets and calls QR service. Because QR is currently created by `createQRService` directly in `apps/api/src/services/order.service.ts:7-8`, consider dependency injection before writing a clean unit test.

### Recipe 7: Migration/Schema Behavior

Assert `Waitlist` unique tier/user behavior using Prisma constraint from `apps/api/prisma/schema.prisma:340`.

### Recipe 8: UI State

Render `TicketSelector`; change quantities; assert total button text updates. Anchor: `apps/web/src/components/events/TicketSelector.tsx:8-74`. This requires adding a web test runner.

## Suggested Test Harness Improvements

1. Add API integration helpers: create test user, organizer, event, tier.
2. Add Prisma cleanup helper.
3. Inject Stripe and QR service dependencies into order service.
4. Add route tests with `app.inject`.
5. Add Playwright for critical UI flows after API stabilizes.

## Drill

Write the first reservation service test outline. Include setup rows, action, expected counters, and cleanup.
