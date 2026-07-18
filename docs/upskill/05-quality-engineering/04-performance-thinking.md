# 04 Performance Thinking

## Measure First

Before optimizing, decide which domain matters: render time, bundle size, network latency, API latency, database query time, worker throughput, memory, or concurrency.

## Likely Hotspots

| Domain | Anchor | Why It Could Matter | Probe |
| --- | --- | --- | --- |
| High-contention DB writes | `apps/api/src/services/reservation.service.ts:52-132` | On-sales create concurrent updates | Load test with low-capacity tier. |
| QR generation | `apps/api/src/services/order.service.ts:91-92` | Many tickets means many images | Time QR generation per ticket. |
| Event search | `apps/api/src/repositories/event.repository.ts:57-80` | `contains` queries can become slow | EXPLAIN query; add search index later. |
| Seating chart | `apps/api/src/services/seating.service.ts:6-20` | Large venues return many seats | Measure payload size and render time. |
| Scanner UX | `apps/web/src/app/scan/[eventId]/page.tsx:49-65` | Door latency affects operations | Track scan-to-response latency. |
| Bundle size | Next build output | Scanner/Stripe libraries can add JS | Analyze route-level bundles. |

## How To Find Common Problems

- N+1: look for loops with Prisma calls. Event list avoids this by including tier/organizer in `apps/api/src/repositories/event.repository.ts:71-80`.
- Serial async work: look for `for` + `await`; sometimes correct, sometimes not. Reservation serial work is intentional in `apps/api/src/services/reservation.service.ts:63-106`.
- Missing indexes: compare query filters to schema indexes. Event filters use `status`, `startsAt`, `category`, all indexed in `apps/api/prisma/schema.prisma:100-104`.
- Unbounded queries: background jobs use `take: 100` in `apps/api/src/jobs/expire-pending-orders.ts:17-20`.
- Cache misuse: React Query defaults are in `apps/web/src/app/providers.tsx:10-18`; query keys must include parameters.

## Drill

Design a k6 scenario for reservation. Define arrival pattern, capacity, expected successes, expected conflicts, and invariant assertion.
