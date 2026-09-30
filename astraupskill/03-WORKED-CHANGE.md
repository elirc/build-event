# Bind the decision to the state-changing write

Paid checkout now creates an intent with an idempotency key based on order.id. The local update includes the captured owner, status, amount, version, and empty intent field. If no row changes, the service reloads the order, rejects incompatible state, or returns the already persisted intent's client secret. The amount guard runs before retrieving an existing intent as well as before creating one.

Completion reloads the full order within a transaction and claims only PENDING. A zero-row claim returns false before inventory or ticket writes. The winning transaction increments sold stock, decrements reservations, advances tier versions, and creates the required tickets. QR storage occurs afterward and remains a separate failure boundary.

The free checkout caller now examines a lost completion result. It reports success only if a reread confirms the same owner's order is actually COMPLETED. A concurrent cancellation produces a conflict rather than a false success message.

Check-in verifies the payload event and stored ticket event, then changes only a VALID ticket for the route event. A losing scan refetches current status and staff metadata. Review each predicate against the corresponding pre-read; retaining a precondition only in the read phase would reopen the race it is meant to prevent.

## Source excerpt

From [apps/api/src/services/order.service.ts](../apps/api/src/services/order.service.ts).

```ts
    async completeOrder(order: Order) {
      const completed = await prisma.$transaction(async (tx) => {
        const fullOrder = await tx.order.findUnique({
          where: { id: order.id },
          include: { user: true, items: true },
        });
        if (!fullOrder || fullOrder.status !== 'PENDING') return false;

        const claimed = await tx.order.updateMany({
          where: { id: fullOrder.id, status: 'PENDING' },
          data: { status: 'COMPLETED', completedAt: new Date(), expiresAt: null },
        });
        if (claimed.count === 0) return false;

        for (const item of fullOrder.items) {
          await tx.ticketTier.update({
            where: { id: item.ticketTierId },
            data: {
              soldCount: { increment: item.quantity },
              reservedCount: { decrement: item.quantity },
              version: { increment: 1 },
            },
          });

          for (let i = 0; i < item.quantity; i++) {
            await tx.ticket.create({
              data: {
                ticketCode: generateTicketCode(),
                orderId: fullOrder.id,
                eventId: fullOrder.eventId,
                tierId: item.ticketTierId,
                status: 'VALID',
                attendeeName: `${fullOrder.user.firstName} ${fullOrder.user.lastName}`,
                attendeeEmail: fullOrder.user.email,
              },
            });
          }
        }
        return true;
      });

      if (!completed) return false;
      const tickets = await prisma.ticket.findMany({ where: { orderId: order.id } });
      await Promise.all(tickets.map((ticket) => qrService.generateAndStore(ticket)));
      return true;
    },
  };
}

function generateTicketCode() {
  return crypto.randomBytes(12).toString('base64url').slice(0, 16);
}
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
