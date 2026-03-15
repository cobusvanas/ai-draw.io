import type { APIGatewayProxyHandler } from 'aws-lambda';
import { eq, desc } from 'drizzle-orm';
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

  const db = getDb();
  const rows = await db.query.diagrams.findMany({
    where: eq(diagrams.userId, authUser.userId),
    orderBy: [desc(diagrams.updatedAt)],
    columns: { id: true, name: true, thumbnail: true, createdAt: true, updatedAt: true },
  });

  return ok(rows);
};
