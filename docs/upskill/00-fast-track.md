# 00 Fast Track

This is the weekend path. It gives you a working mental model without pretending you know every corner of the repo.

## Install, Run, Test

Verified or inferred from `package.json:6-17`, `apps/api/package.json:7-19`, `apps/web/package.json:7-13`, `docker-compose.yml:1-20`, and `.github/workflows/ci.yml:48-52`.

```bash
npm install
cp .env.example .env
docker compose up -d
npm --workspace @ticketing/api run db:push
npm --workspace @ticketing/api run db:seed
npm run dev
```

Checks:

```bash
npm run typecheck
npm run test
npm run lint
npm run build
```

Notes:

- `npm run dev` starts Turbo, which starts workspace dev scripts. The web script defaults to port `3000` in `apps/web/package.json:8`; the API defaults to `3001` in `apps/api/src/config.ts:15-16`.
- If port `3000` is already taken, run from `apps/web`: `npx next dev --port 3002`.
- The database and Redis services are local containers in `docker-compose.yml:1-20`.

## Two End-To-End Flows To Trace

### Flow A: Event Discovery

Open these files first:

- `apps/web/src/app/page.tsx:23-33` - server-side fetch with demo fallback.
- `apps/api/src/routes/event.routes.ts:13-16` - public `/events` route.
- `packages/shared/src/schemas/event.schemas.ts:61-68` - query validation.
- `apps/api/src/repositories/event.repository.ts:45-85` - published-event query and cursor shape.

Pause and predict:

1. What happens if `NEXT_PUBLIC_API_URL` is missing?
2. Which layer decides that only future published events appear?
3. Why does the repository fetch only one ticket tier?

### Flow B: Reserve Tickets

Open these files first:

- `apps/api/src/routes/order.routes.ts:13-21` - reserve endpoint.
- `packages/shared/src/schemas/order.schemas.ts:3-17` - request body contract.
- `apps/api/src/services/reservation.service.ts:16-44` - pending-checkout guard and retry loop.
- `apps/api/src/services/reservation.service.ts:52-132` - transaction and optimistic lock.
- `apps/api/prisma/schema.prisma:140-164` - `TicketTier` inventory fields.

Pause and predict:

1. What invariant is protected by `soldCount + reservedCount <= totalCapacity`?
2. What happens if two requests read the same `version`?
3. Why does the service create an order inside the transaction?

## First 10 Files To Open

1. `README.md:1-35` - project identity and setup.
2. `package.json:1-31` - monorepo scripts and workspaces.
3. `turbo.json:1-21` - task graph and caching.
4. `apps/api/src/server.ts:20-49` - backend composition root.
5. `apps/api/prisma/schema.prisma:10-376` - domain model.
6. `packages/shared/src/schemas/event.schemas.ts:1-71` - shared validation.
7. `apps/api/src/services/reservation.service.ts:1-158` - concurrency-critical logic.
8. `apps/web/src/app/page.tsx:23-108` - event list page.
9. `apps/web/src/app/events/[slug]/page.tsx:46-163` - event detail and availability.
10. `apps/api/tests/auth-schemas.test.ts:1-16` - current test style and gap.

## One Small Safe Change

Documentation-only or code:

- Documentation-only: add a short "Known gaps" note to `README.md` explaining that end-to-end checkout requires Stripe credentials.
- Code change: add one more test to `apps/api/tests/auth-schemas.test.ts` for valid attendee registration. This follows the existing Vitest pattern at `apps/api/tests/auth-schemas.test.ts:4-16`.

## One Check To Run

Run:

```bash
npm run typecheck
npm run test
```

Self-grade:

- Basic: you can run the commands and copy the failing output if they fail.
- Solid: you can identify which workspace failed.
- Strong: you can name the owning layer and propose the smallest fix.

## Teach-Back Exercise

Explain the ticket reservation flow in five sentences:

1. Where the HTTP request enters.
2. Where the input is validated.
3. Where authorization happens.
4. Where inventory is protected.
5. What gets persisted.

## What This Does Not Cover

- Stripe webhook raw-body production hardening.
- Full browser E2E testing.
- Real deployment, observability, and alerting.
- Load testing high-demand ticket sales.
- A completed organizer event creation API integration from the web form.
