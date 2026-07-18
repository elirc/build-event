import type { FastifyInstance } from 'fastify';
import { loginSchema, registerSchema } from '@ticketing/shared';
import { createUserRepository } from '../repositories/user.repository.js';
import { createAuthService } from '../services/auth.service.js';

export async function authRoutes(fastify: FastifyInstance) {
  const authService = createAuthService(createUserRepository(fastify.prisma));

  fastify.post('/auth/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);
    const result = await authService.register(body);
    reply.setCookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/v1/auth/refresh',
    });
    return reply.status(201).send(result);
  });

  fastify.post('/auth/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);
    const result = await authService.login(body.email, body.password);
    reply.setCookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/v1/auth/refresh',
    });
    return result;
  });

  fastify.post('/auth/refresh', async (request) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) return { error: 'Refresh token missing' };
    return authService.refresh(refreshToken);
  });
}
