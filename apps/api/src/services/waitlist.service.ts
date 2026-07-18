import { addHours } from 'date-fns';
import type { PrismaClient } from '@prisma/client';
import { WAITLIST_OFFER_HOURS } from '@ticketing/shared';
import { AppError } from '../utils/errors.js';

export function createWaitlistService(prisma: PrismaClient) {
  return {
    async joinWaitlist(userId: string, tierId: string) {
      const tier = await prisma.ticketTier.findUnique({ where: { id: tierId } });
      if (!tier) throw new AppError('Tier not found', 404);

      const available = tier.totalCapacity - tier.soldCount - tier.reservedCount;
      if (available > 0) throw new AppError('Tickets are still available', 400);

      const lastEntry = await prisma.waitlist.findFirst({
        where: { tierId },
        orderBy: { position: 'desc' },
      });

      return prisma.waitlist.create({
        data: {
          eventId: tier.eventId,
          tierId,
          userId,
          position: (lastEntry?.position ?? 0) + 1,
          status: 'WAITING',
        },
      });
    },

    async offerToNextInLine(tierId: string, quantity: number) {
      const entries = await prisma.waitlist.findMany({
        where: { tierId, status: 'WAITING' },
        orderBy: { position: 'asc' },
        take: quantity,
      });

      for (const entry of entries) {
        await prisma.waitlist.update({
          where: { id: entry.id },
          data: {
            status: 'OFFERED',
            offeredAt: new Date(),
            offerExpiresAt: addHours(new Date(), WAITLIST_OFFER_HOURS),
            notifiedAt: new Date(),
          },
        });
      }
    },
  };
}
