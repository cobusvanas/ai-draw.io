import type { APIGatewayProxyHandler } from 'aws-lambda';
import { eq, desc } from 'drizzle-orm';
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

  const db = getDb();
  const rows = await db
    .select({
      id:           styleProfiles.id,
      name:         styleProfiles.name,
      furnitureStyle:    styleProfiles.furnitureStyle,
      materialPalette:   styleProfiles.materialPalette,
      colourRange:       styleProfiles.colourRange,
      spatialDensity:    styleProfiles.spatialDensity,
      seed:              styleProfiles.seed,
      rawPromptFragment: styleProfiles.rawPromptFragment,
      moodboardUrls:     styleProfiles.moodboardUrls,
      createdAt:    styleProfiles.createdAt,
      updatedAt:    styleProfiles.updatedAt,
    })
    .from(styleProfiles)
    .where(eq(styleProfiles.userId, authUser.userId))
    .orderBy(desc(styleProfiles.updatedAt));

  return ok(rows);
};
