import type { FastifyInstance } from 'fastify';
import { createEventSchema, eventSearchSchema } from '@ticketing/shared';
import { createEventRepository } from '../repositories/event.repository.js';
import { createEventService } from '../services/event.service.js';
import { createSeatingService } from '../services/seating.service.js';
import { authenticate, requireEventAccess, requireRole } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';

export async function eventRoutes(fastify: FastifyInstance) {
  const eventService = createEventService(createEventRepository(fastify.prisma), fastify.prisma);
  const seatingService = createSeatingService(fastify.prisma);

  fastify.get('/events', async (request) => {
    const query = eventSearchSchema.parse(request.query);
    return eventService.findPublished(query);
  });

  fastify.get('/events/:slug', async (request) => {
    const { slug } = request.params as { slug: string };
    const event = await eventService.findBySlug(slug);
    if (!event) throw new AppError('Event not found', 404);
    return event;
  });

  fastify.get('/events/:eventId/availability', async (request) => {
    const { eventId } = request.params as { eventId: string };
    return eventService.getAvailability(eventId);
  });

  fastify.get('/events/:eventId/seating', async (request) => {
    const { eventId } = request.params as { eventId: string };
    const chart = await seatingService.getChart(eventId);
    if (!chart) throw new AppError('Seating chart not found', 404);
    return chart;
  });

  fastify.post(
    '/events',
    { preHandler: [authenticate, requireRole('ORGANIZER', 'ADMIN')] },
    async (request, reply) => {
      const body = createEventSchema.parse(request.body);
      const event = await eventService.create(body, request.user!.userId);
      return reply.status(201).send(event);
    },
  );

  fastify.post(
    '/events/:eventId/publish',
    { preHandler: [authenticate, requireEventAccess('edit')] },
    async (request) => {
      const { eventId } = request.params as { eventId: string };
      return eventService.publish(eventId, request.user!.userId);
    },
  );

  fastify.post(
    '/events/:eventId/cancel',
    { preHandler: [authenticate, requireEventAccess('edit')] },
    async (request) => {
      const { eventId } = request.params as { eventId: string };
      return eventService.cancel(eventId, request.user!.userId);
    },
  );
}
