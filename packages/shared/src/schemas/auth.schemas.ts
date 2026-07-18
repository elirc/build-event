import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(100),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    role: z.enum(['ATTENDEE', 'ORGANIZER']).default('ATTENDEE'),
    organizationName: z.string().min(1).max(200).optional(),
  })
  .refine((data) => data.role !== 'ORGANIZER' || !!data.organizationName, {
    message: 'Organization name is required for organizers',
    path: ['organizationName'],
  });

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
