import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { renderTemplates } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';
import type { RenderTemplateFields } from '../../types/profiles';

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
    description?: string;
    fields?: Partial<RenderTemplateFields>;
    wireframeUrl?: string;
    floorplanUrl?: string;
    depthMapUrl?: string;
  };

  const db = getDb();
  const [template] = await db
    .update(renderTemplates)
    .set({ ...updates, updatedAt: new Date() })
    .where(and(eq(renderTemplates.id, id), eq(renderTemplates.userId, authUser.userId)))
    .returning();

  if (!template) return err('Template not found', 404);

  return ok(template);
};
