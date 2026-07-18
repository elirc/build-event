import fp from 'fastify-plugin';
import Stripe from 'stripe';
import { config } from '../config.js';

export default fp(async (fastify) => {
  const stripe = new Stripe(config.STRIPE_SECRET_KEY, {
    apiVersion: '2024-06-20',
  });
  fastify.decorate('stripe', stripe);
});
