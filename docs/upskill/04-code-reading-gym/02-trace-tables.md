# 02 Trace Tables

## UI-To-API Trace: Event List

| Step | File/Line | Value Shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | `apps/web/src/app/page.tsx:23-30` | API `{ items }` | Next page | Fetch and map | Fallback hides failure. |
| 2 | `apps/api/src/routes/event.routes.ts:13-15` | query object | API route | Zod parse | Bad query becomes 400. |
| 3 | `apps/api/src/repositories/event.repository.ts:57-80` | Prisma query | repository | Filter/sort/include | Cursor sort mismatch risk. |
| 4 | `apps/web/src/app/page.tsx:91-108` | raw event to `EventSummary` | UI | Lowercase category, price number | Cast can hide schema drift. |

## Persistence Trace: Reserve Tickets

| Step | File/Line | Value Shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | `packages/shared/src/schemas/order.schemas.ts:3-17` | `{ eventId, items }` | shared contract | Runtime validation | No tier ownership checked yet. |
| 2 | `apps/api/src/services/reservation.service.ts:64-86` | tier row + item | service | Domain validation | Time-sensitive. |
| 3 | `apps/api/src/services/reservation.service.ts:88-96` | `updateMany` count | service/db | Increment reserved/version | Must retry conflict. |
| 4 | `apps/api/src/services/reservation.service.ts:108-129` | order create | service/db | Persist pending order | Order number risk. |

## Auth/Permission Trace: Check-In

| Step | File/Line | Value Shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | `apps/web/src/app/scan/[eventId]/page.tsx:53-56` | `{ qrToken }` | scanner UI | POST decoded QR | Token sensitivity. |
| 2 | `apps/api/src/middleware/auth.ts:4-15` | bearer token | auth middleware | Set `request.user` | Missing/expired token. |
| 3 | `apps/api/src/middleware/auth.ts:25-48` | event id + user | authz middleware | Owner/team permission | Requires event id param. |
| 4 | `apps/api/src/services/checkin.service.ts:7-48` | QR payload + ticket | service | Verify and update | Duplicate-scan race. |

## Error Trace: Zod Failure

| Step | File/Line | Value Shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | `apps/api/src/routes/event.routes.ts:40-42` | invalid body | route | `createEventSchema.parse` throws | Error leaves route. |
| 2 | `apps/api/src/middleware/error-handler.ts:8-12` | `ZodError` | error handler | 400 with flattened details | Client must handle details. |
| 3 | `apps/web/src/lib/api-client.ts:36-39` | non-OK response | API client | Throws `ApiError` | Server-render pages do not use this helper. |

## Async Trace: Checkout Completion

| Step | File/Line | Value Shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | `apps/api/src/routes/webhook.routes.ts:29-33` | Stripe event | webhook route | Finds pending order | Raw-body risk before this. |
| 2 | `apps/api/src/services/order.service.ts:52-89` | order/items/user | service transaction | Complete, move counters, create tickets | Needs idempotency tests. |
| 3 | `apps/api/src/services/order.service.ts:91-92` | tickets | service side effect | Generate/store QR | Partial failure needs retry. |

## Drill

Create a trace table for waitlist join using `apps/api/src/routes/waitlist.routes.ts:9-16`, `apps/api/src/services/waitlist.service.ts:8-28`, and `apps/api/prisma/schema.prisma:324-351`.
