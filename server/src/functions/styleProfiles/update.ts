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

  const body: {
    name?: string;
    furnitureStyle?: string;
    materialPalette?: string;
    colourRange?: string;
    spatialDensity?: string;
    seed?: number;
    rawPromptFragment?: string;
    moodboardUrls?: string[];
  } = event.body ? JSON.parse(event.body) : {};

  const updates: Partial<typeof existing> = { updatedAt: new Date() };
  if (body.name !== undefined)               updates.name = body.name;
  if (body.furnitureStyle !== undefined)     updates.furnitureStyle = body.furnitureStyle;
  if (body.materialPalette !== undefined)    updates.materialPalette = body.materialPalette;
  if (body.colourRange !== undefined)        updates.colourRange = body.colourRange;
  if (body.spatialDensity !== undefined)     updates.spatialDensity = body.spatialDensity;
  if (body.seed !== undefined)               updates.seed = body.seed;
  if (body.rawPromptFragment !== undefined)  updates.rawPromptFragment = body.rawPromptFragment;
  if (body.moodboardUrls !== undefined)      updates.moodboardUrls = body.moodboardUrls;

  const [updated] = await db
    .update(styleProfiles)
    .set(updates)
    .where(eq(styleProfiles.id, id))
    .returning();

  return ok(updated);
};
