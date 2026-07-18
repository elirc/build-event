# 03 Domain Glossary

| Term | Meaning | Code Anchors | Confusions To Avoid |
| --- | --- | --- | --- |
| User | Account that can buy, organize, scan, or administer. | `apps/api/prisma/schema.prisma:10-40` | Role is global; event access is resource-specific. |
| Organizer | A `User` with organizer fields and role. | `apps/api/prisma/schema.prisma:23-31`, seed organizer in `apps/api/prisma/seed.ts:25-42` | Organizer role alone does not grant access to every event. |
| Team member | Delegated organizer helper with scan/edit flags. | `apps/api/prisma/schema.prisma:42-54`, permission check in `apps/api/src/middleware/auth.ts:36-46` | Not the same as a global admin. |
| Event | Sellable listing with dates, venue, status, organizer, tiers, schedule, seating. | `apps/api/prisma/schema.prisma:56-105` | Public URL uses `slug`, internal mutations often use `eventId`. |
| Ticket tier | Inventory bucket and price point for an event. | `apps/api/prisma/schema.prisma:140-164` | Tier capacity is not venue capacity; total tier capacity is checked in service. |
| Order | Checkout session and purchase record. | `apps/api/prisma/schema.prisma:166-193` | `PENDING` means reserved but unpaid. |
| Order item | Quantity and price snapshot per tier inside an order. | `apps/api/prisma/schema.prisma:203-214` | Do not recompute historical price from current tier price. |
| Ticket | Issued credential after order completion. | `apps/api/prisma/schema.prisma:216-249` | Ticket status is separate from order status. |
| Ticket code | Random credential checked against signed QR payload. | `apps/api/prisma/schema.prisma:217-218`, generated in `apps/api/src/services/order.service.ts:97-99` | QR signature alone is not the only check. |
| Reservation | Temporary inventory hold in `reservedCount`. | `apps/api/src/services/reservation.service.ts:88-118` | Reservation is tier-level here, not seat-specific. |
| Seat hold | Temporary hold on exact seats. | `apps/api/src/services/seating.service.ts:23-47` | Separate from tier `reservedCount`; future work should reconcile them. |
| QR payload | Signed short token containing ticket id, event id, and code. | `packages/ticket-renderer/src/qr.ts:4-23` | Payload uses short keys for QR density. |
| Check-in | State transition from `VALID` to `CHECKED_IN`. | `apps/api/src/services/checkin.service.ts:24-48` | Authorization happens in the route, not inside the service. |
| Waitlist | Queue for sold-out tier availability. | `apps/api/prisma/schema.prisma:324-351`, service in `apps/api/src/services/waitlist.service.ts:8-49` | Offer notification is only represented as timestamp fields in this scaffold. |
| Promo code | Discount record scoped to event and optionally tier. | `apps/api/prisma/schema.prisma:353-376` | Schema exists, but promo application flow is not implemented. |

## Drill

Pick `Order`, `Ticket`, and `TicketTier`. Explain:

1. Which one owns price history?
2. Which one owns entry permission?
3. Which one owns inventory counts?

Strong answer: `OrderItem` owns price snapshot, `Ticket` owns entry credential/status, `TicketTier` owns capacity/sold/reserved counters.
