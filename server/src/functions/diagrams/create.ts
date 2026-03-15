import type { APIGatewayProxyHandler } from 'aws-lambda';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { diagrams } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  let authUser;
  try {
    authUser = getAuthUser(event);
  } catch {
    return err('Unauthorized', 401);
  }

  const { name = 'Untitled Diagram', data = {} } = JSON.parse(event.body || '{}') as {
    name?: string;
    data?: unknown;
  };

  const db = getDb();
  const [diagram] = await db
    .insert(diagrams)
    .values({ userId: authUser.userId, name, data })
    .returning();

  return ok(diagram, 201);
};
