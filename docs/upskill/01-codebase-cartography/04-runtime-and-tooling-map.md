# 04 Runtime And Tooling Map

## Package Manager And Build Graph

- npm workspaces are declared in `package.json:18-21`.
- Turbo tasks are declared in `turbo.json:3-20`.
- Root scripts call Turbo for `dev`, `build`, `lint`, `typecheck`, and `test` in `package.json:7-15`.
- CI runs `npm ci`, Prisma DB push, typecheck, tests, and build in `.github/workflows/ci.yml:48-52`.

## App Scripts

| Workspace | Scripts | Evidence |
| --- | --- | --- |
| API | `dev`, `build`, `start`, `lint`, `typecheck`, `test`, Prisma commands | `apps/api/package.json:7-19` |
| Web | `dev`, `build`, `start`, `lint`, `typecheck` | `apps/web/package.json:7-13` |
| Shared | `build`, `lint`, `typecheck`, placeholder test | `packages/shared/package.json:13-18` |
| Ticket renderer | `build`, `lint`, `typecheck`, placeholder test | `packages/ticket-renderer/package.json:13-18` |

## Runtime Boundaries

| Runtime | Files | Constraints |
| --- | --- | --- |
| Browser/client React | `apps/web/src/components/events/TicketSelector.tsx:1-74`, `apps/web/src/app/scan/[eventId]/page.tsx:1-115` | Browser APIs, hooks, state, camera permission for scanner. |
| Next server render | `apps/web/src/app/page.tsx:23-37`, `apps/web/src/app/events/[slug]/page.tsx:46-75` | Can call APIs during render; demo fallbacks hide API failure. |
| Node API | `apps/api/src/app.ts:1-10`, `apps/api/src/server.ts:20-49` | Fastify lifecycle, plugins, Prisma/Redis/Stripe clients. |
| Worker process | `apps/api/src/jobs/expire-pending-orders.ts:1-27`, `apps/api/src/jobs/release-seat-holds.ts:1-23` | Separate process entry modules; must be idempotent. |
| Shared package | `packages/shared/src/index.ts:1-7` | No runtime-specific side effects; can run in browser and server bundles. |

## Environment Variables

Validated in `apps/api/src/config.ts:4-20`. Public frontend envs are listed in `.env.example:1-11` and CI in `.github/workflows/ci.yml:30-40`.

Key boundaries:

- `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `TICKET_SIGNING_SECRET` are server-only.
- `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are browser-visible.
- `DATABASE_URL`, `REDIS_URL`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` are backend-only.

Senior noticing:

- `apps/api/src/config.ts:5-17` provides development defaults for secrets. That makes local setup easy but should be treated as production risk if deployed unchanged.

## Local Services

- PostgreSQL service: `docker-compose.yml:2-11`.
- Redis service with memory policy: `docker-compose.yml:13-17`.

## Drill

Given a failed CI build on `npm run build`, identify which layer failed:

- Next route compile: web.
- Prisma generate: API/schema.
- TypeScript package export: shared package.
- QR dependency type issue: ticket renderer.

Self-grade: strong answers include the workspace name, owning files, and smallest useful reproduction command.
