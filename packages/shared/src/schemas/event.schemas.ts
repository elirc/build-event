import { z } from 'zod';

export const eventCategorySchema = z.enum([
  'conference',
  'concert',
  'workshop',
  'meetup',
  'sports',
  'theater',
  'festival',
  'other',
]);

export const createTicketTierSchema = z
  .object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    price: z.number().min(0).max(99999),
    totalCapacity: z.number().int().positive().max(100000),
    maxPerOrder: z.number().int().positive().max(10).default(4),
    salesStartAt: z.string().datetime(),
    salesEndAt: z.string().datetime(),
  })
  .refine((data) => new Date(data.salesEndAt) > new Date(data.salesStartAt), {
    message: 'Sales end must be after sales start',
    path: ['salesEndAt'],
  });

export const createEventSchema = z
  .object({
    title: z.string().min(3).max(200),
    description: z.string().min(10).max(10000),
    category: eventCategorySchema,
    venueName: z.string().min(1).max(200),
    venueAddress: z.string().min(5).max(500),
    venueCity: z.string().min(1).max(100),
    venueState: z.string().max(100).optional(),
    venueCountry: z.string().min(2).max(100).default('US'),
    venueCapacity: z.number().int().positive().max(100000),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    timezone: z.string().min(1),
    isOnline: z.boolean().default(false),
    onlineUrl: z.string().url().optional(),
    coverImageUrl: z.string().url().optional(),
    tiers: z.array(createTicketTierSchema).min(1).max(20),
  })
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: 'End time must be after start time',
    path: ['endsAt'],
  })
  .refine((data) => new Date(data.startsAt) > new Date(), {
    message: 'Event must be in the future',
    path: ['startsAt'],
  })
  .refine((data) => !data.isOnline || data.onlineUrl, {
    message: 'Online events require a URL',
    path: ['onlineUrl'],
  });

export const eventSearchSchema = z.object({
  category: eventCategorySchema.optional(),
  search: z.string().max(200).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type CreateTicketTierInput = z.infer<typeof createTicketTierSchema>;
