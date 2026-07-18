# 02 Data Model And Persistence

## Schema Overview

| Area | Models | Anchors |
| --- | --- | --- |
| Auth/users | `User`, `UserRole`, `OrganizerTeamMember` | `apps/api/prisma/schema.prisma:10-54` |
| Events | `Event`, `EventStatus`, `EventCategory`, `EventScheduleItem` | `apps/api/prisma/schema.prisma:56-138` |
| Inventory/orders | `TicketTier`, `Order`, `OrderItem`, `Ticket` | `apps/api/prisma/schema.prisma:140-257` |
| Seating | `SeatingChart`, `Section`, `Row`, `Seat`, `SeatStatus` | `apps/api/prisma/schema.prisma:259-322` |
| Waitlist | `Waitlist`, `WaitlistStatus` | `apps/api/prisma/schema.prisma:324-351` |
| Promo | `PromoCode`, `DiscountType` | `apps/api/prisma/schema.prisma:353-376` |

## Key Relationships

- `User` organizes `Event` through `Event.organizerId` at `apps/api/prisma/schema.prisma:85-86`.
- `Event` owns `TicketTier`, `Order`, `Ticket`, `SeatingChart`, `EventScheduleItem`, `Waitlist`, and `PromoCode` relations at `apps/api/prisma/schema.prisma:88-94`.
- `Order` owns `OrderItem` and `Ticket` at `apps/api/prisma/schema.prisma:184-185`.
- `Ticket` links to `Order`, `Event`, `TicketTier`, optional `Seat`, and optional check-in staff at `apps/api/prisma/schema.prisma:216-249`.

## Invariants

- Ticket tier availability is `totalCapacity - soldCount - reservedCount`, implemented in `apps/api/src/services/reservation.service.ts:77` and `apps/api/src/services/event.service.ts:70`.
- Optimistic lock version lives on `TicketTier.version` in `apps/api/prisma/schema.prisma:156-157`.
- A seat can have at most one ticket because `Ticket.seatId` is unique at `apps/api/prisma/schema.prisma:230`.
- One waitlist entry per user per tier is enforced by `apps/api/prisma/schema.prisma:340`.

## Transactions

- Reservation transaction: validates and increments `reservedCount`, then creates order/items in `apps/api/src/services/reservation.service.ts:52-132`.
- Release transaction: decrements `reservedCount` and expires order in `apps/api/src/services/reservation.service.ts:135-151`.
- Completion transaction: completes order, moves reserved to sold, creates tickets in `apps/api/src/services/order.service.ts:52-89`.

## How To Safely Change The Schema

1. Identify owning flow and model.
2. Update `apps/api/prisma/schema.prisma`.
3. Decide migration vs `db:push`. CI uses `db:push` at `.github/workflows/ci.yml:49`, but production should use migrations.
4. Update seed data if needed in `apps/api/prisma/seed.ts`.
5. Update service invariants and route schemas.
6. Add tests for old data, new data, and migration default behavior.
7. Run `npm --workspace @ticketing/api run db:generate`, `npm run typecheck`, and relevant tests.

## Drill

Add "partial refund" support on paper. Which fields need to change? Which status enum is insufficient? What transaction updates are required?
