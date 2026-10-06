# Review the winner and the losing response

**Exercise one.** Both paid requests use order:<id>:payment-intent. One local binding wins and the other reconciles with the stored association. The fake provider can receive two calls while returning one logical fixture intent. That demonstrates key reuse and local response handling, not a universal exactly-once guarantee.

**Exercise two.** A changed amount, version, status, owner, or existing intent can prevent the captured update from matching. The reread determines whether to return the persisted winner or report conflict. A local rejection cannot undo an already created provider object; operational reconciliation remains a separate concern.

**Exercise three.** Concurrent completion yields one true and one false result, one inventory adjustment for the fixture tier, and two tickets. A free checkout that loses to cancellation must return conflict. Losing to an already completed state can safely return completion only after checking the current owner's order.

**Exercises four and five.** Concurrent scans allow one success. The loser reads stored checkedInAt and checkedInBy details from the winning transition. A QR bound to another event is rejected before mutation, even if its decoding succeeded and the staff member is authorized for the route event.

**Reviewer checklist.** Reviewers should distinguish transaction-contained stock and ticket writes from post-commit QR work, and simulated conditional updates from real database isolation. The test names and final report should retain those limits rather than imply provider, cryptographic, or deployed workflow certification.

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
