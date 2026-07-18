# 01 Testing Strategy

## Current Test Layers

| Layer | Current Evidence | Assessment |
| --- | --- | --- |
| Type tests/typecheck | `npm run typecheck` script in `package.json:11`; CI at `.github/workflows/ci.yml:50` | Strong baseline for contracts. |
| Unit tests | One Vitest file at `apps/api/tests/auth-schemas.test.ts:1-16` | Very sparse. |
| Integration tests | None found | Needed for Prisma/Fastify services. |
| UI tests | None found | Needed for event form/scanner flows. |
| E2E tests | None found | Needed for buyer path. |
| Contract tests | Shared schemas exist but no dedicated route contract tests | Useful for API clients. |

## What Belongs Where

- Unit tests: pure schemas, token helpers, error mapping, QR signing.
- Service tests: reservation, order completion, check-in, waitlist, seating.
- API/router tests: auth middleware, route status codes, IDOR rejection.
- Integration tests: Prisma transaction behavior, concurrent reservation, worker expiry.
- UI tests: form validation, ticket quantity state, scanner result rendering.
- E2E tests: event browse to reserve to checkout confirmation with Stripe mocked.

## What Not To Test

- Prisma generated client internals.
- Tailwind class names unless layout behavior is critical.
- Third-party Stripe/QR scanner internals.
- Implementation details that make refactors painful without protecting behavior.

## Fixtures And Flake Prevention

- Use relative future dates; avoid hard-coded dates because `createEventSchema` requires future starts in `packages/shared/src/schemas/event.schemas.ts:52-55`.
- Mock randomness when testing slug/order/ticket code generation.
- Use isolated database rows per test or clean transactions.
- Avoid real Stripe in unit tests; stub `paymentIntents`.
- For worker tests, call service logic directly before testing BullMQ wiring.

## Drill

Write a test pyramid for `reserveTickets`. Include one unit test, one service integration test, one API route test, and one load/concurrency test.
