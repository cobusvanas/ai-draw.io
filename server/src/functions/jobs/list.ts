import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq, desc } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { generationJobs, renderTemplates } from '../../db/schema';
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

  const profileId = event.queryStringParameters?.profileId ?? null;

  const db = getDb();

  const whereClause = profileId
    ? and(eq(generationJobs.userId, authUser.userId), eq(generationJobs.profileId, profileId))
    : eq(generationJobs.userId, authUser.userId);

  // Join profile name for display in gallery
  const rows = await db
    .select({
      id: generationJobs.id,
      profileId: generationJobs.profileId,
      profileName: renderTemplates.name,
      status: generationJobs.status,
      imageUrl: generationJobs.imageUrl,
      compiledPrompt: generationJobs.compiledPrompt,
      durationMs: generationJobs.durationMs,
      errorMessage: generationJobs.errorMessage,
      createdAt: generationJobs.createdAt,
    })
    .from(generationJobs)
    .leftJoin(renderTemplates, eq(generationJobs.profileId, renderTemplates.id))
    .where(whereClause)
    .orderBy(desc(generationJobs.createdAt));

  return ok(rows);
};
