import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { renderTemplates, styleProfiles } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';

/**
 * PUT /profiles/{id}/style-profile
 * Link or unlink a standalone style profile to a render template.
 * Body: { styleProfileId: string | null }
 */
export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  let authUser;
  try {
    authUser = getAuthUser(event);
  } catch {
    return err('Unauthorized', 401);
  }

  const templateId = event.pathParameters?.id;
  if (!templateId) return err('id is required');

  const body: { styleProfileId?: string | null } = event.body ? JSON.parse(event.body) : {};
  const { styleProfileId } = body;

  if (styleProfileId !== null && styleProfileId !== undefined && typeof styleProfileId !== 'string') {
    return err('styleProfileId must be a string or null', 400);
  }

  const db = getDb();

  const template = await db.query.renderTemplates.findFirst({
    where: and(eq(renderTemplates.id, templateId), eq(renderTemplates.userId, authUser.userId)),
  });
  if (!template) return err('Template not found', 404);

  // If linking, verify the style profile belongs to the same user
  if (styleProfileId) {
    const profile = await db.query.styleProfiles.findFirst({
      where: and(eq(styleProfiles.id, styleProfileId), eq(styleProfiles.userId, authUser.userId)),
    });
    if (!profile) return err('Style profile not found', 404);
  }

  const [updated] = await db
    .update(renderTemplates)
    .set({ styleProfileId: styleProfileId ?? null, updatedAt: new Date() })
    .where(eq(renderTemplates.id, templateId))
    .returning();

  return ok({ styleProfileId: updated.styleProfileId });
};
