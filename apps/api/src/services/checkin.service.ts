import type { PrismaClient } from '@prisma/client';
import { verifyTicketQR } from '@ticketing/ticket-renderer';
import { config } from '../config.js';

export function createCheckinService(prisma: PrismaClient) {
  return {
    async checkIn(qrToken: string, eventId: string, staffUserId: string) {
      const payload = verifyTicketQR(qrToken, config.TICKET_SIGNING_SECRET);
      if (!payload) return { success: false, error: 'Invalid QR code' };
      if (payload.eid !== eventId) return { success: false, error: 'Ticket is not valid for this event' };

      const ticket = await prisma.ticket.findUnique({
        where: { id: payload.tid },
        include: {
          tier: true,
          seat: true,
          event: true,
          checkedInBy: { select: { firstName: true, lastName: true } },
        },
      });

      if (!ticket) return { success: false, error: 'Ticket not found' };
      if (ticket.ticketCode !== payload.code) return { success: false, error: 'Invalid ticket code' };
      if (ticket.eventId !== eventId) {
        return { success: false, error: 'Ticket is not valid for this event' };
      }

      if (ticket.status === 'CHECKED_IN') {
        return {
          success: false,
          error: 'Already checked in',
          alreadyCheckedIn: {
            at: ticket.checkedInAt,
            by: ticket.checkedInBy
              ? `${ticket.checkedInBy.firstName} ${ticket.checkedInBy.lastName}`
              : 'Unknown staff',
          },
        };
      }

      if (ticket.status !== 'VALID') {
        return { success: false, error: `Ticket is ${ticket.status.toLowerCase()}` };
      }

      const checkedInAt = new Date();
      const changed = await prisma.ticket.updateMany({
        where: { id: ticket.id, eventId, status: 'VALID' },
        data: {
          status: 'CHECKED_IN',
          checkedInAt,
          checkedInById: staffUserId,
        },
      });

      if (changed.count === 0) {
        const current = await prisma.ticket.findUnique({
          where: { id: ticket.id },
          include: { checkedInBy: { select: { firstName: true, lastName: true } } },
        });
        if (current?.status === 'CHECKED_IN') {
          return {
            success: false,
            error: 'Already checked in',
            alreadyCheckedIn: {
              at: current.checkedInAt,
              by: current.checkedInBy
                ? `${current.checkedInBy.firstName} ${current.checkedInBy.lastName}`
                : 'Unknown staff',
            },
          };
        }
        return {
          success: false,
          error: current ? `Ticket is ${current.status.toLowerCase()}` : 'Ticket not found',
        };
      }

      return {
        success: true,
        ticket: {
          attendeeName: ticket.attendeeName,
          tierName: ticket.tier.name,
          seatLabel: ticket.seat?.label,
        },
      };
    },
  };
}
