import type { FastifyInstance } from 'fastify';
import { reserveTicketsSchema } from '@ticketing/shared';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { createReservationService } from '../services/reservation.service.js';
import { createOrderService } from '../services/order.service.js';
import { AppError } from '../utils/errors.js';

export async function orderRoutes(fastify: FastifyInstance) {
  const reservationService = createReservationService(fastify.prisma);
  const orderService = createOrderService(fastify.prisma, fastify.stripe);

  fastify.post('/orders/reserve', { preHandler: [authenticate] }, async (request, reply) => {
    const body = reserveTicketsSchema.parse(request.body);
    const order = await reservationService.reserveTickets({
      userId: request.user!.userId,
      eventId: body.eventId,
      items: body.items,
    });
    return reply.status(201).send(order);
  });

  fastify.post('/orders/:orderId/checkout', { preHandler: [authenticate] }, async (request) => {
    const { orderId } = request.params as { orderId: string };
    return orderService.checkout(orderId, request.user!.userId);
  });

  fastify.get('/orders/:orderId', { preHandler: [authenticate] }, async (request) => {
    const { orderId } = request.params as { orderId: string };
    const order = await fastify.prisma.order.findUnique({
      where: { id: orderId },
      include: { event: true, items: { include: { ticketTier: true } }, tickets: true },
    });
    if (!order) throw new AppError('Order not found', 404);
    if (order.userId !== request.user!.userId) throw new AppError('Not your order', 403);
    return order;
  });

  fastify.post('/orders/:orderId/release', { preHandler: [authenticate] }, async (request) => {
    const { orderId } = request.params as { orderId: string };
    const order = await fastify.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError('Order not found', 404);
    if (order.userId !== request.user!.userId) throw new AppError('Not your order', 403);
    await reservationService.releaseReservation(orderId);
    return { released: true };
  });

  fastify.post('/seats/hold', { preHandler: [authenticate] }, async (request) => {
    const body = z
      .object({
        eventId: z.string(),
        seatIds: z.array(z.string()).min(1).max(10),
      })
      .parse(request.body);
    const { createSeatingService } = await import('../services/seating.service.js');
    const seatingService = createSeatingService(fastify.prisma);
    return seatingService.holdSeats({
      eventId: body.eventId,
      seatIds: body.seatIds,
      userId: request.user!.userId,
    });
  });
}
