import type { APIGatewayProxyHandler } from 'aws-lambda';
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

  const {
    name = 'Untitled Template',
    description,
    fields = {},
    wireframeUrl,
    floorplanUrl,
    depthMapUrl,
  } = JSON.parse(event.body || '{}') as {
    name?: string;
    description?: string;
    fields?: Partial<RenderTemplateFields>;
    wireframeUrl?: string;
    floorplanUrl?: string;
    depthMapUrl?: string;
  };

  if (!fields.shopType?.trim()) return err('fields.shopType is required');
  if (!fields.lightingPreset)   return err('fields.lightingPreset is required');
  if (!fields.designStyle)      return err('fields.designStyle is required');

  const db = getDb();
  const [template] = await db
    .insert(renderTemplates)
    .values({ userId: authUser.userId, name, description, fields, wireframeUrl, floorplanUrl, depthMapUrl })
    .returning();

  return ok(template, 201);
};
