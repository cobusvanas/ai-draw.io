import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import sharp from 'sharp';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { generationJobs, renderTemplates } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';
import { callGeminiWithImage } from '../../services/gemini/client';
import {
  editImageWithGemini,
  GeminiImageContentFilterError,
} from '../../services/gemini/imageGenerator';
import { uploadImageBuffer } from '../../services/imagen/storage';
import type { RenderTemplateFields } from '../../types/profiles';

// ─── Handler ──────────────────────────────────────────────────────────────────

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  let authUser;
  try {
    authUser = getAuthUser(event);
  } catch {
    return err('Unauthorized', 401);
  }

  const jobId = event.pathParameters?.id;
  if (!jobId) return err('id is required');

  // ── Parse body ───────────────────────────────────────────────────────────────
  const body: {
    mask_image?: string;
    instruction?: string;
    reference_image?: string;
    strength?: number;
  } = event.body ? JSON.parse(event.body) : {};

  if (!body.mask_image || typeof body.mask_image !== 'string') {
    return err('mask_image is required (base64 PNG string)', 400);
  }
  if (!body.instruction || typeof body.instruction !== 'string' || !body.instruction.trim()) {
    return err('instruction is required', 400);
  }

  const rawStrength = typeof body.strength === 'number' ? body.strength : 72;
  const strength = Math.min(0.95, Math.max(0.40, rawStrength / 100));

  const db = getDb();

  // ── Load job with ownership check ────────────────────────────────────────────
  const job = await db.query.generationJobs.findFirst({
    where: and(eq(generationJobs.id, jobId), eq(generationJobs.userId, authUser.userId)),
  });

  if (!job) return err('Job not found', 404);

  if (job.status !== 'completed') {
    return err('Corrections can only be applied to completed renders', 422);
  }

  if (!job.imageUrl) {
    return err('Job has no image to correct', 422);
  }

  // ── Load render template for style profile ───────────────────────────────────
  let fields: RenderTemplateFields | null = null;
  if (job.profileId) {
    const template = await db.query.renderTemplates.findFirst({
      where: eq(renderTemplates.id, job.profileId),
    });
    if (template) {
      fields = template.fields as RenderTemplateFields;
    }
  }

  // ── Feather the mask with sharp ───────────────────────────────────────────────
  let featheredMaskBase64: string;
  try {
    const maskBuffer = Buffer.from(body.mask_image, 'base64');
    const feathered = await sharp(maskBuffer).blur(12).toBuffer();
    featheredMaskBase64 = feathered.toString('base64');
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Mask processing failed';
    return err(`Mask feathering failed: ${msg}`, 422);
  }

  // ── Optional: extract style from reference image ─────────────────────────────
  let instruction = body.instruction.trim();

  if (body.reference_image && typeof body.reference_image === 'string') {
    try {
      // Strip data URL prefix if present
      const base64 = body.reference_image.replace(/^data:image\/[^;]+;base64,/, '');
      const styleDescriptor = await callGeminiWithImage(
        base64,
        'Describe the furniture or object style in this image in 20 words or less. Return only the description, no preamble.',
        { temperature: 0.2, timeoutMs: 15_000 },
      );
      if (styleDescriptor.trim()) {
        instruction = `${instruction}. Style reference: ${styleDescriptor.trim()}`;
      }
    } catch {
      // Non-critical — proceed without reference style
      console.warn('[correct] Reference image Gemini call failed — proceeding without style descriptor');
    }
  }

  // ── Compose correction prompt ────────────────────────────────────────────────
  const profileFragment = fields?.styleProfile?.raw_prompt_fragment;
  const correctionPrompt = profileFragment
    ? `${profileFragment} ${instruction}`
    : instruction;

  const resolvedSeed = fields?.styleProfile?.seed ?? job.seed ?? undefined;

  // ── Call Gemini edit ─────────────────────────────────────────────────────────
  let editResult: { imageBase64: string; mimeType: string };
  try {
    editResult = await editImageWithGemini(
      job.imageUrl,
      featheredMaskBase64,
      correctionPrompt,
      {
        seed: resolvedSeed,
        strength,
        editMode: 'inpaint_insertion',
      },
    );
  } catch (e) {
    const isFilter = e instanceof GeminiImageContentFilterError;
    const msg = e instanceof Error ? e.message : 'Image edit failed';
    return err(msg, isFilter ? 422 : 500);
  }

  // ── Upload corrected image to S3 ─────────────────────────────────────────────
  const imageBuffer = Buffer.from(editResult.imageBase64, 'base64');
  const { imageUrl: newImageUrl, imageKey: newImageKey } = await uploadImageBuffer(imageBuffer, {
    prefix: 'corrections',
    metadata: {
      'source-job-id': jobId,
      'user-id':       authUser.userId,
    },
  });

  // ── Insert correction job record ─────────────────────────────────────────────
  const [correctionJob] = await db
    .insert(generationJobs)
    .values({
      userId:         job.userId,
      profileId:      job.profileId,
      status:         'correction',
      parentJobId:    job.id,
      compiledPrompt: correctionPrompt,
      imageUrl:       newImageUrl,
      imageKey:       newImageKey,
      seed:           resolvedSeed ?? null,
      fieldsSnapshot: job.fieldsSnapshot,
    })
    .returning();

  return ok(correctionJob);
};
