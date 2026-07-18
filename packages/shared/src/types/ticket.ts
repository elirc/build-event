export type TicketStatus = 'valid' | 'checked_in' | 'cancelled' | 'transferred' | 'refunded';
export type OrderStatus = 'pending' | 'completed' | 'refunded' | 'cancelled' | 'expired';

export interface TicketAvailability {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  available: number;
  maxPerOrder: number;
  isPurchasable: boolean;
  statusLabel: string;
  salesStartAt: string | Date;
  salesEndAt: string | Date;
}
