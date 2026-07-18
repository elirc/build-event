import type { Prisma, PrismaClient } from '@prisma/client';
import { CHECKOUT_SESSION_TIMEOUT_MINUTES } from '@ticketing/shared';
import { AppError, OptimisticLockError } from '../utils/errors.js';
import { generateOrderNumber } from './order-number.js';

export function createReservationService(prisma: PrismaClient) {
  const maxRetryAttempts = 5;
  const checkoutTimeoutMs = CHECKOUT_SESSION_TIMEOUT_MINUTES * 60 * 1000;

  return {
    async reserveTickets(input: {
      userId: string;
      eventId: string;
      items: Array<{ tierId: string; quantity: number }>;
    }) {
      const existingPending = await prisma.order.findFirst({
        where: {
          userId: input.userId,
          eventId: input.eventId,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
      });
      if (existingPending) {
        throw new AppError(
          'You already have a checkout in progress for this event. Complete or cancel it first.',
          409,
          'EXISTING_CHECKOUT',
        );
      }

      for (let attempt = 0; attempt < maxRetryAttempts; attempt++) {
        try {
          return await this.attemptReservation(input);
        } catch (error) {
          if (error instanceof OptimisticLockError && attempt < maxRetryAttempts - 1) {
            await sleep(Math.random() * 100 * (attempt + 1));
            continue;
          }
          throw error;
        }
      }

      throw new AppError('Unable to reserve tickets due to high demand. Please try again.', 503);
    },

    async attemptReservation(input: {
      userId: string;
      eventId: string;
      items: Array<{ tierId: string; quantity: number }>;
    }) {
      return prisma.$transaction(
        async (tx) => {
          const now = new Date();
          let subtotal = 0;
          const orderItems: Array<{
            tierId: string;
            quantity: number;
            unitPrice: number;
            totalPrice: number;
          }> = [];

          for (const item of input.items) {
            const tier = await tx.ticketTier.findUnique({ where: { id: item.tierId } });
            if (!tier) throw new AppError('Ticket tier not found', 404);
            if (tier.eventId !== input.eventId) {
              throw new AppError('Tier does not belong to this event', 400);
            }
            if (now < tier.salesStartAt) throw new AppError(`${tier.name} is not yet on sale`, 400);
            if (now > tier.salesEndAt) throw new AppError(`${tier.name} sales have ended`, 400);
            if (!tier.isActive) throw new AppError(`${tier.name} is not available`, 400);
            if (item.quantity < 1) throw new AppError('Quantity must be at least 1', 400);
            if (item.quantity > tier.maxPerOrder) {
              throw new AppError(`Maximum ${tier.maxPerOrder} ${tier.name} tickets per order`, 400);
            }

            const available = tier.totalCapacity - tier.soldCount - tier.reservedCount;
            if (item.quantity > available) {
              throw new AppError(
                available === 0
                  ? `${tier.name} is sold out`
                  : `Only ${available} ${tier.name} tickets remaining`,
                409,
                available === 0 ? 'SOLD_OUT' : 'INSUFFICIENT_INVENTORY',
              );
            }

            const result = await tx.ticketTier.updateMany({
              where: { id: item.tierId, version: tier.version },
              data: {
                reservedCount: { increment: item.quantity },
                version: { increment: 1 },
              },
            });

            if (result.count === 0) throw new OptimisticLockError();

            const totalPrice = Number(tier.price) * item.quantity;
            subtotal += totalPrice;
            orderItems.push({
              tierId: item.tierId,
              quantity: item.quantity,
              unitPrice: Number(tier.price),
              totalPrice,
            });
          }

          const platformFee = subtotal > 0 ? subtotal * 0.029 + 0.3 : 0;
          return tx.order.create({
            data: {
              orderNumber: await generateOrderNumber(tx),
              userId: input.userId,
              eventId: input.eventId,
              status: 'PENDING',
              subtotal,
              platformFee,
              totalAmount: subtotal + platformFee,
              expiresAt: new Date(Date.now() + checkoutTimeoutMs),
              items: {
                create: orderItems.map((item) => ({
                  ticketTierId: item.tierId,
                  quantity: item.quantity,
                  unitPrice: item.unitPrice,
                  totalPrice: item.totalPrice,
                })),
              },
            },
            include: { items: { include: { ticketTier: true } }, event: true },
          });
        },
        { isolationLevel: 'Serializable' as Prisma.TransactionIsolationLevel },
      );
    },

    async releaseReservation(orderId: string) {
      await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
        if (!order || order.status !== 'PENDING') return;

        for (const item of order.items) {
          await tx.ticketTier.update({
            where: { id: item.ticketTierId },
            data: {
              reservedCount: { decrement: item.quantity },
              version: { increment: 1 },
            },
          });
        }

        await tx.order.update({ where: { id: orderId }, data: { status: 'EXPIRED', expiresAt: null } });
      });
    },
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
