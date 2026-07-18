import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://ticketing_user:ticketing_pass@localhost:5432/ticketing_dev?schema=public'),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32).default('dev-access-secret-change-me-32chars'),
  JWT_REFRESH_SECRET: z.string().min(32).default('dev-refresh-secret-change-me-32chars'),
  STRIPE_SECRET_KEY: z.string().startsWith('sk_').default('sk_test_replace_me'),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').default('whsec_replace_me'),
  TICKET_SIGNING_SECRET: z.string().min(32).default('dev-ticket-secret-change-me-32chars'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
});

export const config = envSchema.parse(process.env);
