# Event Ticketing Platform

TypeScript monorepo for a ticketing platform with a Next.js frontend, Fastify API, Prisma/PostgreSQL data layer, Redis-backed jobs, Stripe checkout hooks, signed QR tickets, and mobile check-in.

## Apps And Packages

- `apps/web`: Next.js App Router UI for event discovery, event detail, ticket selection, organizer event creation, checkout, tickets, and scanner screens.
- `apps/api`: Fastify API with authentication, event management, reservations, checkout, tickets, seating, waitlist, and check-in routes.
- `packages/shared`: shared types, constants, and Zod schemas.
- `packages/ticket-renderer`: signed QR payload and QR image generation.

## Local Setup

```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:push
npm run db:seed
npm run dev
```

Default seeded users:

- `organizer@example.com / Password123!`
- `attendee@example.com / Password123!`
- `staff@example.com / Password123!`

## Concurrency Strategy

Ticket reservations use optimistic locking on `TicketTier.version`. The API reads the tier version, validates availability, and increments `reservedCount` only when the version still matches. A mismatch means another checkout changed inventory first, so the reservation retries with jitter. Confirmed payment moves inventory from `reservedCount` to `soldCount`; expiry jobs release old pending orders.

## Useful Scripts

```bash
npm run build
npm run typecheck
npm run test
npm --workspace @ticketing/api run db:push
npm --workspace @ticketing/api run db:seed
```

## Source-based improvement course

[Start the course](astraupskill/README.md). It complements the existing project and learning documentation with a focused trace, regression, and practice sequence.
