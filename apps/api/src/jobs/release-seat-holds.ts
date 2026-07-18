import { Queue, Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { redisConnectionOptions } from './redis-connection.js';

const prisma = new PrismaClient();
const connection = redisConnectionOptions();

export const seatHoldsQueue = new Queue('seat-holds', { connection });

await seatHoldsQueue.add('release-holds', {}, { repeat: { every: 30 * 1000 } });

export const seatHoldsWorker = new Worker(
  'seat-holds',
  async () => {
    await prisma.seat.updateMany({
      where: { status: 'HELD', heldUntil: { lt: new Date() } },
      data: { status: 'AVAILABLE', heldBy: null, heldUntil: null },
    });
  },
  { connection },
);
