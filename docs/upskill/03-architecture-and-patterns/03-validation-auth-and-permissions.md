# 03 Validation, Auth, And Permissions

## Validation Layers

| Layer | Example | Purpose |
| --- | --- | --- |
| Shared Zod schema | `packages/shared/src/schemas/event.schemas.ts:14-71` | Validate event/tier request shape and cross-field rules. |
| Local Zod schema | `apps/api/src/routes/order.routes.ts:48-54` | Validate route-specific seat hold payload. |
| Service invariant | `apps/api/src/services/event.service.ts:25-40` | Enforce capacity and sales-window business rules. |
| Database constraint | `apps/api/prisma/schema.prisma:340` | Enforce one waitlist entry per tier/user. |

## Authentication

- Access tokens are generated and verified in `apps/api/src/utils/tokens.ts:14-28`.
- `authenticate` reads the bearer token and sets `request.user` in `apps/api/src/middleware/auth.ts:4-15`.
- Auth routes set refresh-token cookies in `apps/api/src/routes/auth.routes.ts:12-16` and `apps/api/src/routes/auth.routes.ts:23-27`.

## Authorization

| Check | Anchor | Why It Matters |
| --- | --- | --- |
| Role gate | `apps/api/src/middleware/auth.ts:17-23` | Organizer-only actions like event creation. |
| Event ownership/team access | `apps/api/src/middleware/auth.ts:25-48` | Resource-specific authorization for publish/cancel/check-in. |
| Order owner | `apps/api/src/services/order.service.ts:17-18` | Prevents IDOR on checkout. |
| Order read/release owner | `apps/api/src/routes/order.routes.ts:34-44` | Prevents users accessing/releasing others' orders. |

## What A Junior Might Miss

- `role: ORGANIZER` does not mean access to every event. `requireEventAccess` checks the event organizer and team membership at `apps/api/src/middleware/auth.ts:32-46`.
- Validation at the route does not replace authorization.
- `findUnique({ id })` must be followed by owner checks for user-owned resources.

## What A Senior Checks

- Every mutation has the right preHandler.
- Every resource-specific read checks ownership or publication state.
- Error messages do not leak sensitive existence information.
- Refresh-token behavior is consistent; `apps/api/src/routes/auth.routes.ts:31-34` currently returns an object for missing token rather than a 401, which should be investigated.
- Cookie settings include secure production behavior. Current cookies set `httpOnly`, `sameSite`, and `path` but not `secure` in `apps/api/src/routes/auth.routes.ts:12-16`.

## Drill

Review a new route: `POST /events/:eventId/team`. Write its validation, authentication, authorization, and IDOR checks before any code.
