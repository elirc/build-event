import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyAccessToken } from '../utils/tokens.js';

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Authentication required' });
  }

  try {
    request.user = verifyAccessToken(header.slice(7));
  } catch {
    return reply.status(401).send({ error: 'Invalid or expired token' });
  }
}

export function requireRole(...roles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
  };
}

export function requireEventAccess(permission: 'scan' | 'edit') {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const eventId = (request.params as { eventId?: string }).eventId;
    const userId = request.user?.userId;
    if (!eventId) return reply.status(400).send({ error: 'Event ID is required' });
    if (!userId) return reply.status(401).send({ error: 'Authentication required' });

    const event = await request.server.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return reply.status(404).send({ error: 'Event not found' });
    if (event.organizerId === userId) return;

    const membership = await request.server.prisma.organizerTeamMember.findUnique({
      where: { userId_organizerId: { userId, organizerId: event.organizerId } },
    });

    if (!membership) return reply.status(403).send({ error: 'Not authorized for this event' });
    if (permission === 'edit' && !membership.canEdit) {
      return reply.status(403).send({ error: 'Edit permission required' });
    }
    if (permission === 'scan' && !membership.canScan) {
      return reply.status(403).send({ error: 'Scan permission required' });
    }
  };
}
