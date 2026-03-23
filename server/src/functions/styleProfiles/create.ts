import type { APIGatewayProxyHandler } from 'aws-lambda';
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

  const {
    name = 'Untitled Style Profile',
    furnitureStyle = '',
    materialPalette = '',
    colourRange = '',
    spatialDensity = 'moderate',
    seed = 0,
    rawPromptFragment = '',
    moodboardUrls = [],
  } = body;

  const db = getDb();
  const [record] = await db
    .insert(styleProfiles)
    .values({
      userId: authUser.userId,
      name,
      furnitureStyle,
      materialPalette,
      colourRange,
      spatialDensity,
      seed,
      rawPromptFragment,
      moodboardUrls,
    })
    .returning();

  return ok(record, 201);
};
