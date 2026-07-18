import jwt from 'jsonwebtoken';
import { config } from '../config.js';

interface AccessPayload {
  userId: string;
  role: 'ATTENDEE' | 'ORGANIZER' | 'ADMIN';
}

interface RefreshPayload {
  userId: string;
  tokenVersion: number;
}

export function generateAccessToken(payload: AccessPayload) {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: '15m' });
}

export function generateRefreshToken(payload: RefreshPayload) {
  return jwt.sign(payload, config.JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, config.JWT_SECRET) as AccessPayload;
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, config.JWT_REFRESH_SECRET) as RefreshPayload;
}
