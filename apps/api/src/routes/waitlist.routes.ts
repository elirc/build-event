import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { createWaitlistService } from '../services/waitlist.service.js';

export async function waitlistRoutes(fastify: FastifyInstance) {
  const waitlistService = createWaitlistService(fastify.prisma);

  fastify.post('/waitlist', { preHandler: [authenticate] }, async (request, reply) => {
    const body = z.object({ tierId: z.string().min(1) }).parse(request.body);
    const entry = await waitlistService.joinWaitlist(request.user!.userId, body.tierId);
    return reply.status(201).send(entry);
  });
}
