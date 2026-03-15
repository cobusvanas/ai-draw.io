import jwt from 'jsonwebtoken';
import type { User } from '../db/schema';

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

export function signToken(user: Pick<User, 'id' | 'email' | 'role'>): string {
  // @types/jsonwebtoken v9 narrows expiresIn to StringValue; cast to bypass the constraint
  return (jwt.sign as (p: object, s: string, o: { expiresIn: string }) => string)(
    { userId: user.id, email: user.email, role: user.role } satisfies JwtPayload,
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
}
