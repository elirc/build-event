# 02 Framework Mental Models

## Next.js App Router

Mental model: files under `apps/web/src/app` define routes. Server Components can fetch data during render; Client Components use hooks, effects, and browser APIs.

**Repo examples:**

- Event list page fetches API data server-side in `apps/web/src/app/page.tsx:23-37`.
- Event detail page fetches event and availability server-side in `apps/web/src/app/events/[slug]/page.tsx:46-75`.
- Checkout page is a Client Component because it uses state, effects, and Stripe Elements in `apps/web/src/app/events/[slug]/checkout/page.tsx:1-99`.
- Scanner page is a Client Component because it uses `useEffect`, refs, and camera scanner code in `apps/web/src/app/scan/[eventId]/page.tsx:1-115`.

Pitfalls:

- Server-rendered demo fallbacks can mask API outages.
- Client-only packages should be dynamically imported, as scanner does in `apps/web/src/app/scan/[eventId]/page.tsx:33-35`.
- Auth stored only in client memory (`apps/web/src/lib/api-client.ts:1-5`) does not automatically work for server-rendered pages.

Drill: Convert the event list fallback into an explicit error banner design. Do not implement it; write the files and states you would touch.

## React State And Effects

Mental model: render is pure; effects synchronize with external systems; state should live at the smallest owner that needs it.

**Repo examples:**

- Query client is created once with `useState` in `apps/web/src/app/providers.tsx:7-19`.
- Ticket quantities live in `TicketSelector` local state in `apps/web/src/components/events/TicketSelector.tsx:8-20`.
- Scanner side effects start and clean up in `apps/web/src/app/scan/[eventId]/page.tsx:30-75`.
- Dynamic tier fields use React Hook Form field arrays in `apps/web/src/components/forms/TicketTierEditor.tsx:6-12`.

Pitfalls:

- Stale closures in effects when dependencies are incomplete. Scanner depends on `params.eventId` at `apps/web/src/app/scan/[eventId]/page.tsx:76`.
- Form `datetime-local` values may not satisfy `z.string().datetime()`.
- Local state in ticket selector does not persist into checkout yet.

Drill: In `TicketSelector`, identify the state owner for selected quantities and the missing boundary to create an order.

## Fastify

Mental model: build a server, register plugins, register routes, attach hooks/middleware, set error handling.

**Repo examples:**

- Fastify instance factory in `apps/api/src/server.ts:20-49`.
- CORS, helmet, cookie, rate limit, database, Redis, and Stripe plugins registered in `apps/api/src/server.ts:32-38`.
- Routes registered with prefix `/api/v1` in `apps/api/src/server.ts:40-46`.
- Error handler set at `apps/api/src/server.ts:48`.

Pitfalls:

- Plugin registration order matters when routes expect `fastify.prisma`, `fastify.redis`, or `fastify.stripe`.
- Webhook raw-body verification can be broken by JSON parsing unless explicitly configured.
- Route preHandlers are easy to forget on new mutations.

Drill: Add a hypothetical `/events/:eventId/team` route. Which preHandlers should it use and why?

## Prisma

Mental model: Prisma schema defines models and relationships; Prisma Client turns those into typed queries. Transactions protect multi-step consistency.

**Repo examples:**

- Data source and generator in `apps/api/prisma/schema.prisma:1-8`.
- Event/tier/order/ticket models in `apps/api/prisma/schema.prisma:56-249`.
- Reservation transaction in `apps/api/src/services/reservation.service.ts:52-132`.
- Order-completion transaction in `apps/api/src/services/order.service.ts:52-89`.

Pitfalls:

- Decimal values become Prisma Decimal objects; code often converts with `Number(...)`, e.g. `apps/api/src/services/reservation.service.ts:98-103`.
- `findUnique` does not guarantee tenant ownership; routes/services must check owner.
- Count-based order number generation can collide under concurrency.

Drill: Find three indexes in the schema and explain which query each supports.

## BullMQ And Workers

Mental model: queues schedule work; workers process it. Jobs must be idempotent because they can retry or overlap.

**Repo examples:**

- Order expiry queue repeats every minute in `apps/api/src/jobs/expire-pending-orders.ts:10-27`.
- Seat hold release queue repeats every 30 seconds in `apps/api/src/jobs/release-seat-holds.ts:9-23`.
- Redis connection options are parsed in `apps/api/src/jobs/redis-connection.ts:1-11`.

Pitfalls:

- Worker modules must actually be started in deployment.
- Repeat registration at module load can duplicate schedules if not managed carefully.
- Workers need logging and error handling beyond the scaffold.

Drill: Write the idempotency condition for `releaseReservation`.

## Stripe

Mental model: the server creates PaymentIntents; the browser confirms payment; webhooks are the source of truth for asynchronous payment status.

**Repo examples:**

- PaymentIntent create/retrieve in `apps/api/src/services/order.service.ts:29-49`.
- Webhook route in `apps/api/src/routes/webhook.routes.ts:10-43`.
- Checkout UI uses Stripe Elements in `apps/web/src/app/events/[slug]/checkout/page.tsx:1-99`.

Pitfalls:

- Webhook signature verification requires raw body.
- Webhooks retry, so completion must be idempotent.
- PaymentIntent status and order status can diverge during failures.

Drill: Explain why the client should not mark an order completed just because Stripe redirects.
