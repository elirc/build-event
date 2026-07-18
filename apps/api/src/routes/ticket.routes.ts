import type { FastifyInstance } from 'fastify';
import { authenticate } from '../middleware/auth.js';

export async function ticketRoutes(fastify: FastifyInstance) {
  fastify.get('/tickets/mine', { preHandler: [authenticate] }, async (request) => {
    return fastify.prisma.ticket.findMany({
      where: { order: { userId: request.user!.userId } },
      orderBy: { createdAt: 'desc' },
      include: {
        event: true,
        tier: true,
        seat: true,
      },
    });
  });
}
