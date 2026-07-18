# 01 System Map

## Repo Shape

This is a TypeScript npm-workspace monorepo. Workspaces are declared in `package.json:18-21`, and Turbo coordinates build/test/lint/typecheck tasks in `turbo.json:1-21`.

```text
buildevent/
  apps/
    web/              Next.js App Router frontend
    api/              Fastify API, Prisma, workers, services
  packages/
    shared/           Zod schemas, DTO-ish types, constants
    ticket-renderer/  signed QR payloads and QR image generation
  docker-compose.yml  local PostgreSQL + Redis
  .github/workflows/  CI
```

## Runtime Surfaces

| Surface | Owner | Evidence | Public Interface |
| --- | --- | --- | --- |
| Browser UI | `apps/web` | Next routes in `apps/web/src/app/page.tsx:36-89`, `apps/web/src/app/events/[slug]/page.tsx:71-144`, scanner in `apps/web/src/app/scan/[eventId]/page.tsx:25-115` | Pages, forms, API client calls |
| API server | `apps/api` | Fastify composition in `apps/api/src/server.ts:20-49` | `/api/v1/*` routes |
| Shared contracts | `packages/shared` | Exports in `packages/shared/src/index.ts:1-7` | Zod schemas, constants, types |
| Persistence | `apps/api/prisma` | Prisma datasource and models in `apps/api/prisma/schema.prisma:1-376` | Prisma Client |
| Background jobs | `apps/api/src/jobs` | BullMQ queues in `apps/api/src/jobs/expire-pending-orders.ts:10-27` and `apps/api/src/jobs/release-seat-holds.ts:9-23` | Worker entry modules |
| QR package | `packages/ticket-renderer` | QR signing/generation in `packages/ticket-renderer/src/qr.ts:10-48` | `signTicketPayload`, `verifyTicketQR`, `generateTicketQR` |

## Ownership Boundaries

| Boundary | Owns | Must Not Own | Example |
| --- | --- | --- | --- |
| UI pages/components | Rendering, local interaction, form state, calling APIs | Database rules, Stripe secret logic, inventory consistency | Event detail fetches event and availability in `apps/web/src/app/events/[slug]/page.tsx:46-68` |
| API routes | HTTP shape, route-level validation, auth middleware, response status | Deep business invariants if service exists | Reserve route delegates to service in `apps/api/src/routes/order.routes.ts:13-21` |
| Services | Business rules, transactions, side effects coordination | Framework-specific rendering | Reservation service owns inventory invariants in `apps/api/src/services/reservation.service.ts:52-132` |
| Repositories | Query construction, includes, persistence access | Request parsing or UI shape | Event query builder in `apps/api/src/repositories/event.repository.ts:45-85` |
| Shared package | Runtime-agnostic contracts | Secrets, database calls, browser APIs | Event schemas in `packages/shared/src/schemas/event.schemas.ts:14-71` |

## Public Interfaces And Private Internals

Public-ish:

- HTTP routes registered under `/api/v1` in `apps/api/src/server.ts:40-46`.
- Shared package exports in `packages/shared/src/index.ts:1-7`.
- Ticket renderer package exports in `packages/ticket-renderer/src/index.ts:1`.
- UI routes under `apps/web/src/app`.

Private internals:

- Service implementations under `apps/api/src/services`.
- Repository helper functions under `apps/api/src/repositories`.
- Fastify plugin setup in `apps/api/src/plugins`.
- Demo fallback data in `apps/web/src/lib/demo-data.ts`.

Senior noticing:

- The public contract is split across Zod schemas, route paths, Prisma models, and frontend normalization. That is common in early repos, but it means contract changes need careful tracing.
- The scanner and checkout UI exist, but full authenticated browser flows are not wired end-to-end in this scaffold.
