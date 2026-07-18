import type { UserRepository } from '../repositories/user.repository.js';
import { sanitizeUser } from '../repositories/user.repository.js';
import { AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/tokens.js';

export function createAuthService(userRepo: UserRepository) {
  return {
    async register(input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role: 'ATTENDEE' | 'ORGANIZER';
      organizationName?: string;
    }) {
      const existing = await userRepo.findByEmail(input.email);
      if (existing) throw new AppError('Email already registered', 409);

      if (input.role === 'ORGANIZER' && !input.organizationName) {
        throw new AppError('Organization name is required for organizers', 400);
      }

      const passwordHash = await hashPassword(input.password);
      const user = await userRepo.create({ ...input, passwordHash });
      const accessToken = generateAccessToken({ userId: user.id, role: user.role });
      const refreshToken = generateRefreshToken({ userId: user.id, tokenVersion: user.tokenVersion });

      return { user: sanitizeUser(user), accessToken, refreshToken };
    },

    async login(email: string, password: string) {
      const user = await userRepo.findByEmail(email);
      if (!user) throw new AppError('Invalid email or password', 401);

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) throw new AppError('Invalid email or password', 401);

      const accessToken = generateAccessToken({ userId: user.id, role: user.role });
      const refreshToken = generateRefreshToken({ userId: user.id, tokenVersion: user.tokenVersion });
      return { user: sanitizeUser(user), accessToken, refreshToken };
    },

    async refresh(refreshToken: string) {
      const payload = verifyRefreshToken(refreshToken);
      const user = await userRepo.findById(payload.userId);
      if (!user || user.tokenVersion !== payload.tokenVersion) {
        throw new AppError('Invalid refresh token', 401);
      }

      return {
        accessToken: generateAccessToken({ userId: user.id, role: user.role }),
        user: sanitizeUser(user),
      };
    },
  };
}
