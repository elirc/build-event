# 05 Security Checklist

## Repo-Specific Risks

| Risk | What To Check | Anchor |
| --- | --- | --- |
| Authorization/IDOR | Owner checks on user-owned orders | `apps/api/src/services/order.service.ts:17-18`, `apps/api/src/routes/order.routes.ts:34-44` |
| Event resource access | `requireEventAccess` on event mutations/scanner | `apps/api/src/middleware/auth.ts:25-48` |
| Input validation | Zod parse before service calls | `apps/api/src/routes/event.routes.ts:13-15`, `apps/api/src/routes/order.routes.ts:13-15` |
| QR forgery | Signed payload and DB code check | `packages/ticket-renderer/src/qr.ts:10-31`, `apps/api/src/services/checkin.service.ts:21-22` |
| Webhook spoofing | Stripe signature verification | `apps/api/src/routes/webhook.routes.ts:10-27` |
| Session cookies | `httpOnly`, `sameSite`, secure in prod | `apps/api/src/routes/auth.routes.ts:12-16` |
| Secrets | Server-only env validation | `apps/api/src/config.ts:4-20` |
| Rate limiting | Global Fastify rate limit | `apps/api/src/server.ts:35` |
| XSS | Avoid rendering unsanitized rich text | Event description rendered as text in `apps/web/src/app/events/[slug]/page.tsx:101-103` |
| CSRF | Cookie refresh endpoint and credentials | `apps/web/src/lib/api-client.ts:20-28`, `apps/api/src/routes/auth.routes.ts:31-34` |
| SQL injection | Prisma query builder | `apps/api/src/repositories/event.repository.ts:57-80` |
| File uploads | Not implemented | Future risk for cover images. |

## Pre-Merge Security Checklist

- [ ] Does every mutation require auth?
- [ ] Does every resource-specific mutation check owner/team/access?
- [ ] Are request bodies parsed by Zod or equivalent?
- [ ] Are secrets kept out of `NEXT_PUBLIC_*`?
- [ ] Are webhook signatures verified against raw payload?
- [ ] Are tokens/cookies configured differently for production if needed?
- [ ] Are errors helpful without leaking sensitive data?
- [ ] Is there a test for permission failure?
- [ ] Is there rate limiting or abuse protection for high-risk endpoints?

## What A Junior Might Miss

- A role check is not the same as resource authorization.
- A signed QR code can still represent a refunded or transferred ticket.
- Server Components that fetch directly do not use the browser API client's refresh behavior.

## Drill

Audit `POST /seats/hold`. What abuse is possible? What mitigations would you add?
