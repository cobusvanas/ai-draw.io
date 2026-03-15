import type { APIGatewayProxyHandler } from 'aws-lambda';
import { eq } from 'drizzle-orm';
import { loadSecrets } from '../utils/secretsManager';
import { getDb } from '../db';
import { users } from '../db/schema';
import { getAuthUser } from '../middleware/auth';
import { ok, err } from '../utils/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  let authUser;
  try {
    authUser = getAuthUser(event);
  } catch {
    return err('Unauthorized', 401);
  }

  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, authUser.userId) });

  if (!user) return err('User not found', 404);

  return ok({ id: user.id, email: user.email, name: user.name, avatar: user.avatar, role: user.role });
};
