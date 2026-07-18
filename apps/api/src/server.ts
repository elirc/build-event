import crypto from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import cookie from '@fastify/cookie';
import { config } from './config.js';
import databasePlugin from './plugins/database.js';
import redisPlugin from './plugins/redis.js';
import stripePlugin from './plugins/stripe.js';
import { errorHandler } from './middleware/error-handler.js';
import { authRoutes } from './routes/auth.routes.js';
import { eventRoutes } from './routes/event.routes.js';
import { orderRoutes } from './routes/order.routes.js';
import { ticketRoutes } from './routes/ticket.routes.js';
import { checkinRoutes } from './routes/checkin.routes.js';
import { waitlistRoutes } from './routes/waitlist.routes.js';
import { webhookRoutes } from './routes/webhook.routes.js';

export async function buildApp() {
  const app = Fastify({
    logger:
      config.NODE_ENV === 'test'
        ? false
        : {
            level: config.NODE_ENV === 'production' ? 'info' : 'debug',
            transport: config.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
          },
    genReqId: () => crypto.randomUUID(),
  });

  await app.register(cors, { origin: config.FRONTEND_URL, credentials: true });
  await app.register(helmet);
  await app.register(cookie);
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  await app.register(databasePlugin);
  await app.register(redisPlugin);
  await app.register(stripePlugin);

  await app.register(authRoutes, { prefix: '/api/v1' });
  await app.register(eventRoutes, { prefix: '/api/v1' });
  await app.register(orderRoutes, { prefix: '/api/v1' });
  await app.register(ticketRoutes, { prefix: '/api/v1' });
  await app.register(checkinRoutes, { prefix: '/api/v1' });
  await app.register(waitlistRoutes, { prefix: '/api/v1' });
  await app.register(webhookRoutes, { prefix: '/api/v1' });

  app.setErrorHandler(errorHandler);
  return app;
}
