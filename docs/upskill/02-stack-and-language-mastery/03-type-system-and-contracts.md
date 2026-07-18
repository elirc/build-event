# 03 Type System And Contracts

## Concept: Runtime Validation vs Static Types

TypeScript checks compile-time shapes. Zod checks runtime input. Both are needed for API boundaries.

**Repo examples:**

- Register/login schemas in `packages/shared/src/schemas/auth.schemas.ts:3-28`.
- Event and tier schemas in `packages/shared/src/schemas/event.schemas.ts:14-71`.
- Reserve schema in `packages/shared/src/schemas/order.schemas.ts:3-17`.
- Route parsing in `apps/api/src/routes/event.routes.ts:13-15`, `apps/api/src/routes/event.routes.ts:40-42`, and `apps/api/src/routes/order.routes.ts:13-15`.

Failure modes:

- Trusting `request.body` without parsing.
- Using TypeScript types generated from Zod but skipping Zod at runtime.
- Casting API data into a type without verifying it, as frontend normalization does in `apps/web/src/app/page.tsx:91-108` and `apps/web/src/app/events/[slug]/page.tsx:146-163`.

Drill: Pick one route and identify the static type and runtime validator.

## Concept: Shared Contract Package

Shared contracts reduce drift when frontend and backend both import the same schemas and types.

**Repo examples:**

- Shared exports in `packages/shared/src/index.ts:1-7`.
- Frontend form uses `createEventSchema` and `CreateEventInput` in `apps/web/src/app/organizer/events/new/page.tsx:3-14`.
- Backend create route parses `createEventSchema` in `apps/api/src/routes/event.routes.ts:40-42`.

Failure modes:

- Shared package becomes too broad and imports server-only code.
- Schema changes break UI fields silently if no tests cover the form.
- Shared schemas are not enough for domain invariants such as total tier capacity at `apps/api/src/services/event.service.ts:25-32`.

Drill: Add a hypothetical `ageRestriction` field. Where does it belong: shared schema, Prisma schema, service rule, UI, or all of them?

## Concept: `unknown`, `any`, And Unsafe Casts

Use `unknown` at untrusted boundaries and narrow it. Avoid `any` because it bypasses the type system.

**Repo examples:**

- API client details are `unknown` in `apps/web/src/lib/api-client.ts:7-15`, which is safer than `any`.
- Event pages cast raw API data into view types in `apps/web/src/app/events/[slug]/page.tsx:64-65` and `apps/web/src/app/events/[slug]/page.tsx:152`.
- `request.params` casts appear in route files, e.g. `apps/api/src/routes/event.routes.ts:18-20`.

Failure modes:

- A cast hides a contract mismatch until runtime.
- A route params cast assumes the path parameter exists.
- Frontend API data parsing can drift from backend response shape.

Drill: Replace one frontend cast with a Zod parser design on paper. What schema would you write?

## Concept: Discriminated States

Domain states should be explicit and finite.

**Repo examples:**

- `OrderStatus` enum in `apps/api/prisma/schema.prisma:195-201`.
- `TicketStatus` enum in `apps/api/prisma/schema.prisma:251-257`.
- `SeatStatus` enum in `apps/api/prisma/schema.prisma:317-322`.
- `WaitlistStatus` enum in `apps/api/prisma/schema.prisma:345-351`.

Failure modes:

- Missing transition guards.
- UI renders raw enum text without user-friendly mapping.
- New enum value breaks switch-like logic.

Drill: Write allowed transitions for `TicketStatus`. Which service enforces each transition today?

## Concept: Public Exports

Package `exports` control what other workspaces can import.

**Repo examples:**

- Shared package export map in `packages/shared/package.json:8-15`.
- Ticket renderer export map in `packages/ticket-renderer/package.json:8-15`.

Failure modes:

- Importing private internal paths across packages.
- Exporting too many internals and making them hard to change later.

Drill: Decide whether `QRPayload` should remain exported. What are the costs?
