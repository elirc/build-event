import type { PrismaClient } from '@prisma/client';
import type { Redis } from 'ioredis';
import type Stripe from 'stripe';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
    redis: Redis;
    stripe: Stripe;
  }

  interface FastifyRequest {
    user?: {
      userId: string;
      role: 'ATTENDEE' | 'ORGANIZER' | 'ADMIN';
    };
  }
}
