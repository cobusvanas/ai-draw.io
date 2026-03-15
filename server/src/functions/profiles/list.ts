import type { APIGatewayProxyHandler } from 'aws-lambda';
import { eq, desc } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { renderTemplates } from '../../db/schema';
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
  const rows = await db.query.renderTemplates.findMany({
    where: eq(renderTemplates.userId, authUser.userId),
    orderBy: [desc(renderTemplates.updatedAt)],
    columns: { id: true, name: true, description: true, createdAt: true, updatedAt: true },
  });

  return ok(rows);
};
