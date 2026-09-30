# Follow a scan that loses the race

Start with a ticket in VALID state for event-1. Both staff requests decode a payload naming that ticket, matching event, and ticket code. They load the same initial ticket snapshot. Mark these reads as observations rather than ownership of the future transition.

Let staff A execute the conditional update first. The database predicate includes ticket identifier, event-1, and VALID. Its successful update stores CHECKED_IN, a timestamp, and A's staff identifier. Staff B's identical state predicate now changes zero rows.

Follow B into the reread branch. The response reports Already checked in using the persisted timestamp and staff relation. It must not invent a second successful admission or use B's own attempted values. Compare this trace with the stateful fake, which records the predicate and preserves the winner's metadata.

Repeat with a payload naming event-2 while the route is event-1. The service stops before looking up or changing the ticket. Repeat with matching payload but a stored ticket from another event; the second binding check rejects it. These traces show why both payload and stored relationships are checked. They do not replace a real signature test because the fixture controls QR decoding directly.

## Source excerpt

From [apps/api/src/services/checkin.service.ts](../apps/api/src/services/checkin.service.ts).

```ts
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
