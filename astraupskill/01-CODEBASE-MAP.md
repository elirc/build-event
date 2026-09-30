# Find three different state boundaries

createOrderService exposes checkout and completeOrder. checkout loads the order, checks owner, pending state, and expiry, then chooses free completion or paid payment setup. Paid checkout validates the amount, reuses an existing intent when present, or creates one using a key derived from the stable order identifier.

The returned intent is bound with an updateMany predicate including owner, PENDING state, amount, captured updatedAt, and a null existing intent. A losing caller reloads the order and reconciles with the persisted intent rather than overwriting it unconditionally.

completeOrder performs the order claim, inventory changes, and ticket inserts within one Prisma transaction. QR generation follows commit. The check-in route authorizes staff for the route event and passes that event identifier into createCheckinService. The service binds both the decoded payload and stored ticket to that event before attempting VALID-to-CHECKED_IN.

The regression file supplies stateful fakes at these boundaries. Its conditional-update simulations expose competing requests and record the predicates used. When investigating a failure, separate provider intent creation, local order completion, QR generation, and scanning; success in one does not automatically establish success in the others.

## Source excerpt

From [apps/api/src/services/checkin.service.ts](../apps/api/src/services/checkin.service.ts).

```ts
import type { PrismaClient } from '@prisma/client';
import { verifyTicketQR } from '@ticketing/ticket-renderer';
import { config } from '../config.js';

export function createCheckinService(prisma: PrismaClient) {
  return {
    async checkIn(qrToken: string, eventId: string, staffUserId: string) {
      const payload = verifyTicketQR(qrToken, config.TICKET_SIGNING_SECRET);
      if (!payload) return { success: false, error: 'Invalid QR code' };
      if (payload.eid !== eventId) return { success: false, error: 'Ticket is not valid for this event' };

      const ticket = await prisma.ticket.findUnique({
        where: { id: payload.tid },
        include: {
          tier: true,
          seat: true,
          event: true,
          checkedInBy: { select: { firstName: true, lastName: true } },
        },
      });

      if (!ticket) return { success: false, error: 'Ticket not found' };
      if (ticket.ticketCode !== payload.code) return { success: false, error: 'Invalid ticket code' };
      if (ticket.eventId !== eventId) {
        return { success: false, error: 'Ticket is not valid for this event' };
      }

      if (ticket.status === 'CHECKED_IN') {
        return {
          success: false,
          error: 'Already checked in',
          alreadyCheckedIn: {
            at: ticket.checkedInAt,
            by: ticket.checkedInBy
              ? `${ticket.checkedInBy.firstName} ${ticket.checkedInBy.lastName}`
              : 'Unknown staff',
          },
        };
      }

      if (ticket.status !== 'VALID') {
        return { success: false, error: `Ticket is ${ticket.status.toLowerCase()}` };
      }

      const checkedInAt = new Date();
      const changed = await prisma.ticket.updateMany({
        where: { id: ticket.id, eventId, status: 'VALID' },
        data: {
          status: 'CHECKED_IN',
          checkedInAt,
          checkedInById: staffUserId,
        },
      });

      if (changed.count === 0) {
        const current = await prisma.ticket.findUnique({
          where: { id: ticket.id },
          include: { checkedInBy: { select: { firstName: true, lastName: true } } },
        });
        if (current?.status === 'CHECKED_IN') {
          return {
            success: false,
            error: 'Already checked in',
            alreadyCheckedIn: {
              at: current.checkedInAt,
              by: current.checkedInBy
                ? `${current.checkedInBy.firstName} ${current.checkedInBy.lastName}`
                : 'Unknown staff',
            },
          };
        }
        return {
          success: false,
          error: current ? `Ticket is ${current.status.toLowerCase()}` : 'Ticket not found',
        };
      }

      return {
        success: true,
        ticket: {
          attendeeName: ticket.attendeeName,
          tierName: ticket.tier.name,
          seatLabel: ticket.seat?.label,
        },
      };
    },
  };
}
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
