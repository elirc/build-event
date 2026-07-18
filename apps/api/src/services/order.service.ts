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
        await this.completeOrder(order);
        return { status: 'completed', orderId: order.id };
      }

      if (order.stripePaymentIntentId) {
        const paymentIntent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
        return { clientSecret: paymentIntent.client_secret };
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(Number(order.totalAmount) * 100),
        currency: 'usd',
        metadata: {
          orderId: order.id,
          eventId: order.eventId,
          orderNumber: order.orderNumber,
        },
      });

      await prisma.order.update({
        where: { id: orderId },
        data: { stripePaymentIntentId: paymentIntent.id },
      });

      return { clientSecret: paymentIntent.client_secret };
    },

    async completeOrder(order: Order) {
      await prisma.$transaction(async (tx) => {
        const fullOrder = await tx.order.findUnique({
          where: { id: order.id },
          include: { user: true, items: true },
        });
        if (!fullOrder || fullOrder.status !== 'PENDING') return;

        await tx.order.update({
          where: { id: fullOrder.id },
          data: { status: 'COMPLETED', completedAt: new Date(), expiresAt: null },
        });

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
      });

      const tickets = await prisma.ticket.findMany({ where: { orderId: order.id } });
      await Promise.all(tickets.map((ticket) => qrService.generateAndStore(ticket)));
    },
  };
}

function generateTicketCode() {
  return crypto.randomBytes(12).toString('base64url').slice(0, 16);
}
