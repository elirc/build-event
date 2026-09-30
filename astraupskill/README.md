# Make checkout, completion, and scanning retry-safe

BuildEvent connects an order to payment setup, inventory consumption, issued tickets, and venue check-in. Repeated requests occur naturally at each boundary. A retry should not create a different payment intent, consume reserved stock twice, or admit the same ticket twice. A signed ticket for another event must not become valid merely because a staff member can scan at the current event.

The improvement uses a stable provider idempotency key for checkout, a conditional local payment-intent binding, a one-winner order-completion update, and an event-scoped ticket state transition. It also validates payment amounts before any provider call and checks the actual final state when a free checkout loses a completion race.

This course follows those mechanisms through the service code and controlled regressions. Start with the map, then distinguish provider idempotency from local transactions and conditional updates. Practice asks you to predict races and rejected requests; the separate solutions explain the final state and caller response.

The new tests simulate Prisma operations, payment responses, and QR verification. They establish service contracts and predicates, not real Stripe exactly-once delivery, cryptographic verification, or database isolation. The verification chapter records the commands that actually ran and preserves those limits rather than treating every passing fixture as an external integration test.

## Source excerpt

From [apps/api/src/services/order.service.ts](../apps/api/src/services/order.service.ts).

```ts
import crypto from 'node:crypto';
import type { Order, PrismaClient } from '@prisma/client';
import type Stripe from 'stripe';
import { AppError } from '../utils/errors.js';
import { createQRService } from './qr.service.js';

export function createOrderService(prisma: PrismaClient, stripe: Stripe) {
  const qrService = createQRService(prisma);

  return {
    async checkout(orderId: string, userId: string) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: { include: { ticketTier: true } }, event: true },
      });

      if (!order) throw new AppError('Order not found', 404);
      if (order.userId !== userId) throw new AppError('Not your order', 403);
      if (order.status !== 'PENDING') throw new AppError('Order is not in checkout state', 400);
      if (order.expiresAt && order.expiresAt < new Date()) {
        throw new AppError('Checkout session has expired. Please start over.', 410, 'CHECKOUT_EXPIRED');
      }

      if (Number(order.totalAmount) === 0) {
        const completed = await this.completeOrder(order);
        if (!completed) {
          const current = await prisma.order.findUnique({ where: { id: order.id } });
          if (!current || current.userId !== userId || current.status !== 'COMPLETED') {
            throw new AppError('Order changed while checkout was completing. Please try again.', 409);
          }
        }
        return { status: 'completed', orderId: order.id };
      }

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
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)


## Extended source-grounded course

Continue with the [extended course](extended-course/README.md) for deeper source traces, independent exercises, and separate reviews. The extension is being delivered in installments; its navigation identifies the material currently available.
