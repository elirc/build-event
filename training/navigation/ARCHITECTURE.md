# buildevent architecture, reconstructed with evidence (commit 645435c)

## System context
```
Browser (Next 14 App Router, apps/web) --fetch--> Fastify API (apps/api, :3001, /api/v1)
                                                    |-- Postgres 16 (Prisma 5)   inventory counters, orders, tickets
                                                    |-- Redis 7 (ioredis)        decorated but unused on main; BullMQ job files not started
                                                    |-- Stripe (PaymentIntents)  checkout + webhook
Door phone (/scan/[eventId], html5-qrcode) ------> POST /events/:eventId/checkin
packages/shared (Zod schemas, types, limits)  ·  packages/ticket-renderer (HS256 JWT + QR image)
```
Evidence: `package.json` (workspaces, turbo), `apps/api/src/server.ts:20-50`, `apps/api/src/plugins/{database,redis,stripe}.ts`, `docker-compose.yml`,
`packages/ticket-renderer/src/qr.ts`, `apps/web/src/app/scan/[eventId]/page.tsx`.

## Components and responsibilities
| component | where | notes |
|---|---|---|
| Composition root | `apps/api/src/server.ts` | plugins → routes under `/api/v1` → error handler. `app.ts` only listens. |
| Plugins (decorators) | `apps/api/src/plugins/*.ts` | `fastify.prisma`, `fastify.redis`, `fastify.stripe` (types in `src/types/fastify.d.ts`) |
| Routes | `apps/api/src/routes/*.routes.ts` | parse with Zod, then call a service. Some routes query Prisma directly (`ticket.routes.ts`, `checkin.routes.ts:18-28`, `order.routes.ts:28-46`) |
| Services | `apps/api/src/services/*.ts` | factory functions `createXService(prisma, …)`, no classes, no DI container |
| Repositories | `apps/api/src/repositories/*.ts` | only for users and events. Orders and tickets use Prisma directly in services, so the layering is inconsistent |
| Jobs | `apps/api/src/jobs/*.ts` | BullMQ Queue + Worker created **at import time**. **Nothing imports them** |
| Shared contracts | `packages/shared/src` | Zod schemas used by both the API (`reserveTicketsSchema`) and the web types. Constants like the hold timeout (`limits.ts`) |
| Ticket renderer | `packages/ticket-renderer/src/qr.ts` | sign/verify `{tid,eid,code}` as HS256, `noTimestamp`. `QRCode.toDataURL` |
| Web | `apps/web/src/app/**` | server components fetch the API and **fall back to demo data** on any error (`events/[slug]/page.tsx:66-68`, `my-tickets/page.tsx:36-40`) |

## Three key flows, file by file
**1. Reserve (hold inventory)**: `POST /orders/reserve`
`order.routes.ts:13-21` (auth preHandler, `reserveTicketsSchema`) → `reservation.service.ts:11-45` (existing-pending guard, then a retry loop) →
`attemptReservation :47-133`: a `Serializable` interactive transaction: for each item, read the tier and validate the sales window, capacity and `maxPerOrder` →
a version-checked `updateMany` incrementing `reservedCount` → `generateOrderNumber(tx)` (`order-number.ts:5-9`, **count(*)**) → `order.create` with items and
`expiresAt = now + 10 min`. Errors: `AppError` → mapped status. Everything else → 500 (`error-handler.ts:23`).

**2. Pay and fulfil**: `POST /orders/:orderId/checkout` → Stripe webhook
`order.service.ts:11-50`: ownership/status/expiry checks → free orders complete inline → otherwise retrieve or create a PaymentIntent (metadata.orderId) →
store `stripePaymentIntentId`. Stripe then calls `POST /webhooks/stripe` (`webhook.routes.ts:10-43`): verify the signature (on a **re-serialized** body) →
`payment_intent.succeeded` → `completeOrder` (`order.service.ts:52-93`): a transaction flips the order to COMPLETED, moves `reservedCount` → `soldCount`,
and creates N tickets. After commit, it renders and stores QR data URLs (`qr.service.ts`). `payment_intent.canceled` → `releaseReservation`.

**3. Check-in at the door**: `POST /events/:eventId/checkin`
`scan/[eventId]/page.tsx:49-66` decodes the QR → `apiClient` POST → `checkin.routes.ts:9-16` (auth + `requireEventAccess('scan')`, `middleware/auth.ts:25-47`:
organizer or a team member with `canScan`) → `checkin.service.ts:7-58`: `verifyTicketQR` (HS256) → load the ticket → compare `ticketCode` → status checks →
update to CHECKED_IN. (The working tree has uncommitted changes to this flow. Read `git diff` to see them, but don't modify them.)

## Data model (`apps/api/prisma/schema.prisma`)
- `Event 1─* TicketTier` (inventory: `totalCapacity`, `soldCount`, `reservedCount`, `version`). **Available = total − sold − reserved** is computed, not stored.
- `Order` (PENDING → COMPLETED | EXPIRED | CANCELLED | REFUNDED, `expiresAt`, `stripePaymentIntentId @unique`) `1─* OrderItem(ticketTierId, quantity)`.
- `Ticket` (per seat or admission: `ticketCode @unique`, `status`, `checkedInAt`, optional `seatId @unique`, `qrCodeDataUrl` stored as text).
- Seating: `SeatingChart → Section → Row → Seat(status, heldBy, heldUntil)`, which is **not linked** to orders or reservations.
- `Waitlist(tierId, userId, position)`, `PromoCode` (no code path applies promo codes).
- The migrations folder is **git-ignored** (`.gitignore:10`), so the schema is applied with `db push`.

## Dependency boundaries
The web app depends on `@ticketing/shared` only (types and schemas), never on API code. The API depends on both packages. Packages build to `dist/` and are consumed via
workspace symlinks (`node_modules/@ticketing/*`), so **you must build the packages before API typecheck or tests** (turbo `dependsOn: ["^build"]`).

## Test strategy (as it is)
One Vitest file (`apps/api/tests/auth-schemas.test.ts`, a Zod schema). The other workspaces echo. CI (`.github/workflows/ci.yml`) starts Postgres and Redis services and
runs `db:push`, `typecheck`, `test` and `build`, but no test uses the services. **There are no integration, concurrency or load tests.**

## Build and deploy
Turborepo (`turbo.json`). The API is built with `prisma generate && tsc`. There's no Dockerfile, no deploy config and no health endpoint. Only local `docker-compose.yml`
(Postgres + Redis with `allkeys-lru`). Config is Zod-validated env with **defaults for every secret** (`config.ts`).

## Load-relevant facts (read these before any drop-day work)
- Prisma pool: implicit (`cpus*2+1`, `pool_timeout` 10 s), one client in the API plus one per job module.
- Rate limit: global 100/min per IP, in-memory (`server.ts:35`).
- Stripe: SDK defaults, 80 s timeout (`plugins/stripe.ts`).
- Redis: `maxRetriesPerRequest: null` (waits forever), `allkeys-lru` in compose.
- Measured on this laptop: 40 concurrent reservations → 35 × 500 (M1). bcrypt compare ≈ 1.3 s.
