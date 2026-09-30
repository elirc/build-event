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
