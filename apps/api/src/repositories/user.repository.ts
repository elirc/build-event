import type { PrismaClient, User } from '@prisma/client';

export function sanitizeUser(user: User) {
  const { passwordHash, ...safe } = user;
  void passwordHash;
  return safe;
}

export function createUserRepository(prisma: PrismaClient) {
  return {
    findByEmail(email: string) {
      return prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    },

    findById(id: string) {
      return prisma.user.findUnique({ where: { id } });
    },

    create(input: {
      email: string;
      passwordHash: string;
      firstName: string;
      lastName: string;
      role: 'ATTENDEE' | 'ORGANIZER';
      organizationName?: string;
    }) {
      return prisma.user.create({
        data: {
          ...input,
          email: input.email.toLowerCase(),
        },
      });
    },
  };
}

export type UserRepository = ReturnType<typeof createUserRepository>;
