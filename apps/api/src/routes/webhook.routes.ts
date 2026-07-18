import type { FastifyInstance } from 'fastify';
import { config } from '../config.js';
import { createOrderService } from '../services/order.service.js';
import { createReservationService } from '../services/reservation.service.js';

export async function webhookRoutes(fastify: FastifyInstance) {
  const orderService = createOrderService(fastify.prisma, fastify.stripe);
  const reservationService = createReservationService(fastify.prisma);

  fastify.post('/webhooks/stripe', async (request, reply) => {
    const signature = request.headers['stripe-signature'] as string | undefined;
    if (!signature) return reply.status(400).send({ error: 'Missing Stripe signature' });

    let event;
    try {
      const rawBody =
        typeof request.body === 'string' || Buffer.isBuffer(request.body)
          ? request.body
          : JSON.stringify(request.body ?? {});
      event = fastify.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        config.STRIPE_WEBHOOK_SECRET,
      );
    } catch {
      return reply.status(400).send({ error: 'Invalid webhook signature' });
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata.orderId;
      const order = await fastify.prisma.order.findUnique({ where: { id: orderId } });
      if (order?.status === 'PENDING') await orderService.completeOrder(order);
    }

    if (event.type === 'payment_intent.canceled') {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata.orderId;
      if (orderId) await reservationService.releaseReservation(orderId);
    }

    return { received: true };
  });
}
