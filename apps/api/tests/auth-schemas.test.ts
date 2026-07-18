import { describe, expect, it } from 'vitest';
import { registerSchema } from '@ticketing/shared';

describe('auth schemas', () => {
  it('requires organization name for organizer registration', () => {
    const parsed = registerSchema.safeParse({
      email: 'organizer@example.com',
      password: 'Password123!',
      firstName: 'Sarah',
      lastName: 'Chen',
      role: 'ORGANIZER',
    });

    expect(parsed.success).toBe(false);
  });
});
