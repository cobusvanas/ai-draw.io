import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { styleProfiles } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';
import { callGeminiWithImages } from '../../services/gemini/client';
import { withRetry } from '../../services/gemini/retry';
import { fetchImageAsBase64 } from '../../services/imagen/conditioning';

const MOODBOARD_ANALYSIS_PROMPT = `You are an interior design style analyser. Analyse these mood board images and return ONLY a valid JSON object with no preamble, no markdown fences, no explanation. Return exactly this shape:
{
  "furniture_style": "<max 20 words — forms, era, weight, silhouette>",
  "material_palette": "<max 20 words — surfaces, finishes, textures>",
  "colour_range": "<max 15 words — dominant tones and accents>",
  "spatial_density": "<one of exactly: sparse | moderate | layered>"
}`;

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

  const body: { imageUrls?: unknown } = event.body ? JSON.parse(event.body) : {};
  const { imageUrls } = body;

  if (!Array.isArray(imageUrls) || imageUrls.length < 3 || imageUrls.length > 10) {
    return err('imageUrls must be an array of 3 to 10 URLs', 400);
  }
  for (const url of imageUrls) {
    if (typeof url !== 'string' || !url.startsWith('http')) {
      return err('Each imageUrl must be a valid HTTP(S) URL string', 400);
    }
  }

  const db = getDb();

  const record = await db.query.styleProfiles.findFirst({
    where: and(eq(styleProfiles.id, id), eq(styleProfiles.userId, authUser.userId)),
  });
  if (!record) return err('Style profile not found', 404);

  // Fetch all images in parallel
  let fetchedImages: Array<{ base64: string; mimeType: string }>;
  try {
    fetchedImages = await Promise.all(imageUrls.map((url) => fetchImageAsBase64(url)));
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to fetch one or more images';
    return err(`Image fetch failed: ${msg}`, 422);
  }

  const primaryMimeType = fetchedImages[0]?.mimeType ?? 'image/jpeg';
  const base64List = fetchedImages.map((img) => img.base64);

  let rawResponse: string;
  try {
    rawResponse = await withRetry(
      () =>
        callGeminiWithImages(
          base64List,
          'Analyse these interior design mood board images and return the JSON style profile.',
          {
            systemInstruction: MOODBOARD_ANALYSIS_PROMPT,
            temperature: 0.15,
            timeoutMs: 30_000,
            imageMimeType: primaryMimeType,
          },
        ),
      { maxAttempts: 2, baseDelayMs: 1000 },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Gemini analysis failed';
    return err(`Style analysis failed: ${msg}`, 502);
  }

  let parsed: {
    furniture_style: string;
    material_palette: string;
    colour_range: string;
    spatial_density: 'sparse' | 'moderate' | 'layered';
  };
  try {
    const stripped = rawResponse
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();
    parsed = JSON.parse(stripped);
  } catch {
    return err('Failed to parse style analysis response from Gemini', 502);
  }

  const validDensities = ['sparse', 'moderate', 'layered'] as const;
  if (!validDensities.includes(parsed.spatial_density as 'sparse' | 'moderate' | 'layered')) {
    return err(`Invalid spatial_density value: ${parsed.spatial_density}`, 502);
  }

  const seed = Math.floor(Math.random() * 99999);
  const rawPromptFragment =
    `${parsed.furniture_style}. ${parsed.material_palette}. ` +
    `${parsed.colour_range}. ${parsed.spatial_density} spatial arrangement.`;

  // Save analysed data + moodboard URLs to the style profile record
  const [updated] = await db
    .update(styleProfiles)
    .set({
      furnitureStyle:    parsed.furniture_style,
      materialPalette:   parsed.material_palette,
      colourRange:       parsed.colour_range,
      spatialDensity:    parsed.spatial_density,
      seed,
      rawPromptFragment,
      moodboardUrls:     imageUrls,
      updatedAt:         new Date(),
    })
    .where(eq(styleProfiles.id, id))
    .returning();

  return ok(updated);
};
