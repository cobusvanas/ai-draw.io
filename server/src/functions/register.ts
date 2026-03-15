import type { APIGatewayProxyHandler } from 'aws-lambda';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { loadSecrets } from '../utils/secretsManager';
import { getDb } from '../db';
import { users } from '../db/schema';
import { signToken } from '../utils/jwt';
import { ok, err } from '../utils/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  const { email, password, name } = JSON.parse(event.body || '{}') as {
    email?: string;
    password?: string;
    name?: string;
  };

  if (!email || !password || !name) {
    return err('email, password, and name are required');
  }

  if (password.length < 8) {
    return err('Password must be at least 8 characters');
  }

  const db = getDb();

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return err('Email already in use', 409);

  const hashed = await bcrypt.hash(password, 10);

  const [user] = await db
    .insert(users)
    .values({ email, name, password: hashed })
    .returning();

  const token = signToken(user);

  return ok({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token }, 201);
};
