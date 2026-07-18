import type { PrismaClient } from '@prisma/client';
import { verifyTicketQR } from '@ticketing/ticket-renderer';
import { config } from '../config.js';

export function createCheckinService(prisma: PrismaClient) {
  return {
    async checkIn(qrToken: string, staffUserId: string) {
      const payload = verifyTicketQR(qrToken, config.TICKET_SIGNING_SECRET);
      if (!payload) return { success: false, error: 'Invalid QR code' };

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

      await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          status: 'CHECKED_IN',
          checkedInAt: new Date(),
          checkedInById: staffUserId,
        },
      });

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
