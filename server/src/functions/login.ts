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

  const { email, password } = JSON.parse(event.body || '{}') as {
    email?: string;
    password?: string;
  };

  if (!email || !password) return err('email and password are required');

  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });

  if (!user || !user.password) return err('Invalid credentials', 401);

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return err('Invalid credentials', 401);

  const token = signToken(user);

  return ok({
    user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar, role: user.role },
    token,
  });
};
