import type { PrismaClient } from '@prisma/client';
import { SEAT_HOLD_TIMEOUT_MINUTES } from '@ticketing/shared';

export function createSeatingService(prisma: PrismaClient) {
  return {
    async getChart(eventId: string) {
      return prisma.seatingChart.findUnique({
        where: { eventId },
        include: {
          sections: {
            orderBy: { sortOrder: 'asc' },
            include: {
              rows: {
                orderBy: { sortOrder: 'asc' },
                include: { seats: { orderBy: { seatNumber: 'asc' } } },
              },
            },
          },
        },
      });
    },

    async holdSeats(input: { seatIds: string[]; userId: string; eventId: string }) {
      const holdUntil = new Date(Date.now() + SEAT_HOLD_TIMEOUT_MINUTES * 60 * 1000);
      const result = await prisma.seat.updateMany({
        where: {
          id: { in: input.seatIds },
          status: 'AVAILABLE',
          row: { section: { seatingChart: { eventId: input.eventId } } },
        },
        data: { status: 'HELD', heldBy: input.userId, heldUntil: holdUntil },
      });

      if (result.count === input.seatIds.length) return { success: true, failedSeatIds: [] };

      await prisma.seat.updateMany({
        where: { id: { in: input.seatIds }, heldBy: input.userId },
        data: { status: 'AVAILABLE', heldBy: null, heldUntil: null },
      });

      const unavailable = await prisma.seat.findMany({
        where: { id: { in: input.seatIds }, status: { not: 'AVAILABLE' } },
        select: { id: true },
      });

      return { success: false, failedSeatIds: unavailable.map((seat) => seat.id) };
    },
  };
}
