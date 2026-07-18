import { Queue, Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { createReservationService } from '../services/reservation.service.js';
import { redisConnectionOptions } from './redis-connection.js';

const prisma = new PrismaClient();
const connection = redisConnectionOptions();
const reservationService = createReservationService(prisma);

export const orderExpiryQueue = new Queue('order-expiry', { connection });

await orderExpiryQueue.add('check-expired', {}, { repeat: { every: 60 * 1000 } });

export const orderExpiryWorker = new Worker(
  'order-expiry',
  async () => {
    const expired = await prisma.order.findMany({
      where: { status: 'PENDING', expiresAt: { lt: new Date() } },
      take: 100,
    });

    for (const order of expired) {
      await reservationService.releaseReservation(order.id);
    }
  },
  { connection },
);
