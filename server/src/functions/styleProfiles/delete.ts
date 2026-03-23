import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { styleProfiles } from '../../db/schema';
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
  const existing = await db.query.styleProfiles.findFirst({
    where: and(eq(styleProfiles.id, id), eq(styleProfiles.userId, authUser.userId)),
  });

  if (!existing) return err('Style profile not found', 404);

  await db.delete(styleProfiles).where(eq(styleProfiles.id, id));

  return ok({ message: 'Style profile deleted' });
};
