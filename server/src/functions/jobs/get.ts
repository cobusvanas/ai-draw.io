import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { generationJobs } from '../../db/schema';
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
  const job = await db.query.generationJobs.findFirst({
    where: and(eq(generationJobs.id, id), eq(generationJobs.userId, authUser.userId)),
  });

  if (!job) return err('Job not found', 404);

  return ok(job);
};
