# Idempotency keys are not database transactions

Two paid checkout requests may both reach paymentIntents.create. The stable order-derived key asks the provider to associate those requests with the same operation. The local fake intentionally observes two calls with one key, so the test does not claim that the application prevented every duplicate HTTP request.

Conditional persistence protects the local association. The order must still match its captured state before a newly returned intent is stored. A competing winner's intent is reread when necessary. A provider effect and the local update are separate systems; losing the local predicate does not prove the provider created nothing.

Order completion uses a different mechanism. PENDING-to-COMPLETED is claimed inside the same transaction as stock and ticket writes. Only the winner proceeds with those changes. Check-in needs a single conditional ticket update scoped to event and VALID status; a loser reads the stored check-in metadata.

Amount validation protects both new and existing-intent paths. Finite positive totals must convert to safe integer cents of at least one. Exact zero follows the free path. A cancelled free order cannot be reported completed merely because the original snapshot was pending. These contracts complement one another and require different assertions.

## Source excerpt

From [apps/api/src/services/order.service.ts](../apps/api/src/services/order.service.ts).

```ts
      const totalAmount = Number(order.totalAmount);
      const amount = Math.round(totalAmount * 100);
      if (!Number.isFinite(totalAmount) || totalAmount <= 0 || !Number.isSafeInteger(amount) || amount < 1) {
        throw new AppError('Order has an invalid payment amount', 409, 'INVALID_ORDER_AMOUNT');
      }
      if (order.stripePaymentIntentId) {
        const paymentIntent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
        return { clientSecret: paymentIntent.client_secret };
      }
      const paymentIntent = await stripe.paymentIntents.create(
        {
          amount,
          currency: 'usd',
          metadata: {
            orderId: order.id,
            eventId: order.eventId,
            orderNumber: order.orderNumber,
          },
        },
        { idempotencyKey: `order:${order.id}:payment-intent` },
      );

      const claimed = await prisma.order.updateMany({
        where: {
          id: orderId,
          userId,
          status: 'PENDING',
          totalAmount: order.totalAmount,
          updatedAt: order.updatedAt,
          stripePaymentIntentId: null,
        },
        data: { stripePaymentIntentId: paymentIntent.id },
      });

      if (claimed.count === 0) {
        const current = await prisma.order.findUnique({ where: { id: orderId } });
        if (!current) throw new AppError('Order not found', 404);
        if (current.userId !== userId) throw new AppError('Not your order', 403);
        if (current.status !== 'PENDING' || Number(current.totalAmount) !== Number(order.totalAmount)) {
          throw new AppError('Order changed while checkout was starting. Please try again.', 409);
        }
        if (!current.stripePaymentIntentId) {
          throw new AppError('Checkout changed while payment was starting. Please try again.', 409);
        }
        if (current.stripePaymentIntentId !== paymentIntent.id) {
          const persistedIntent = await stripe.paymentIntents.retrieve(current.stripePaymentIntentId);
          return { clientSecret: persistedIntent.client_secret };
        }
      }

      return { clientSecret: paymentIntent.client_secret };
    },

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
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
