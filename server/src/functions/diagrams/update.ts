import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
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

  const id = event.pathParameters?.id;
  if (!id) return err('id is required');

  const updates = JSON.parse(event.body || '{}') as {
    name?: string;
    data?: unknown;
    thumbnail?: string;
  };

  const db = getDb();

  const [diagram] = await db
    .update(diagrams)
    .set({ ...updates, updatedAt: new Date() })
    .where(and(eq(diagrams.id, id), eq(diagrams.userId, authUser.userId)))
    .returning();

  if (!diagram) return err('Diagram not found', 404);

  return ok(diagram);
};
