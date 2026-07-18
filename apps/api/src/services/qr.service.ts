import type { PrismaClient } from '@prisma/client';
import { generateTicketQR } from '@ticketing/ticket-renderer';
import { config } from '../config.js';

export function createQRService(prisma: PrismaClient) {
  return {
    async generateAndStore(ticket: { id: string; eventId: string; ticketCode: string }) {
      const qrCodeDataUrl = await generateTicketQR(ticket, config.TICKET_SIGNING_SECRET);
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { qrCodeDataUrl },
      });
      return qrCodeDataUrl;
    },
  };
}
