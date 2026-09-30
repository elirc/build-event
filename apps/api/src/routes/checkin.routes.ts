import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate, requireEventAccess } from '../middleware/auth.js';
import { createCheckinService } from '../services/checkin.service.js';

export async function checkinRoutes(fastify: FastifyInstance) {
  const checkinService = createCheckinService(fastify.prisma);

  fastify.post(
    '/events/:eventId/checkin',
    { preHandler: [authenticate, requireEventAccess('scan')] },
    async (request) => {
      const body = z.object({ qrToken: z.string().min(1) }).parse(request.body);
      const { eventId } = request.params as { eventId: string };
      return checkinService.checkIn(body.qrToken, eventId, request.user!.userId);
    },
  );

  fastify.get(
    '/events/:eventId/checkin/stats',
    { preHandler: [authenticate, requireEventAccess('scan')] },
    async (request) => {
      const { eventId } = request.params as { eventId: string };
      const [sold, checkedIn] = await Promise.all([
        fastify.prisma.ticket.count({ where: { eventId, status: { in: ['VALID', 'CHECKED_IN'] } } }),
        fastify.prisma.ticket.count({ where: { eventId, status: 'CHECKED_IN' } }),
      ]);
      return { sold, checkedIn, remaining: sold - checkedIn };
    },
  );
}
