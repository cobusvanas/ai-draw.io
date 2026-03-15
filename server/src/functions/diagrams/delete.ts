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

  const db = getDb();

  const deleted = await db
    .delete(diagrams)
    .where(and(eq(diagrams.id, id), eq(diagrams.userId, authUser.userId)))
    .returning({ id: diagrams.id });

  if (!deleted.length) return err('Diagram not found', 404);

  return ok({ message: 'Deleted' });
};
