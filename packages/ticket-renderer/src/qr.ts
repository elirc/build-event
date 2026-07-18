import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';

export interface QRPayload {
  tid: string;
  eid: string;
  code: string;
}

export function signTicketPayload(
  ticket: { id: string; eventId: string; ticketCode: string },
  signingSecret: string,
) {
  const payload: QRPayload = {
    tid: ticket.id,
    eid: ticket.eventId,
    code: ticket.ticketCode,
  };

  return jwt.sign(payload, signingSecret, {
    algorithm: 'HS256',
    noTimestamp: true,
  });
}

export function verifyTicketQR(token: string, signingSecret: string): QRPayload | null {
  try {
    return jwt.verify(token, signingSecret) as QRPayload;
  } catch {
    return null;
  }
}

export async function generateTicketQR(
  ticket: { id: string; eventId: string; ticketCode: string },
  signingSecret: string,
): Promise<string> {
  const token = signTicketPayload(ticket, signingSecret);
  return QRCode.toDataURL(token, {
    width: 300,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });
}
