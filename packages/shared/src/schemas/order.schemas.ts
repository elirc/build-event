import { z } from 'zod';

export const reserveTicketsSchema = z.object({
  eventId: z.string().min(1),
  items: z
    .array(
      z.object({
        tierId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1)
    .max(10),
});

export const applyPromoSchema = z.object({
  code: z.string().min(1).max(50),
});

export type ReserveTicketsInput = z.infer<typeof reserveTicketsSchema>;
