/**
 * POST /profiles/smart-generate
 *
 * Converts a natural-language interior description into a RenderTemplateFields
 * configuration, then immediately renders it via Imagen.
 *
 * Flow:
 *   1. Receive { intent, targetModel?, templateId?, templateName? }
 *   2. Call Gemini (smart-profile-gen) to convert intent → RenderTemplateFields JSON
 *   3. Create or update a render template record
 *   4. Run the orchestrate → Imagen pipeline
 *   5. Persist a generationJob record and return the full result
 */

import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { renderTemplates, generationJobs } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';
import { generateSmartProfile } from '../../services/gemini';
import { orchestratePrompt } from '../../services/promptOrchestrator';
import type { TargetModel } from '../../services/promptOrchestrator';
import { generateImage, ImagenContentFilterError } from '../../services/imagen';
import type { RenderTemplateFields } from '../../types/profiles';

function deriveTemplateName(intent: string, fallback = 'Smart Template'): string {
  const clean = intent.trim().replace(/\s+/g, ' ');
  if (!clean) return fallback;
  const truncated = clean.length > 50 ? clean.slice(0, 47).trimEnd() + '…' : clean;
  return truncated.charAt(0).toUpperCase() + truncated.slice(1);
}

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  let authUser;
  try {
    authUser = getAuthUser(event);
  } catch {
    return err('Unauthorized', 401);
  }

  const body: {
    intent?: string;
    targetModel?: TargetModel;
    templateId?: string;
    templateName?: string;
  } = event.body ? JSON.parse(event.body) : {};

  const intent = body.intent?.trim();
  if (!intent) return err('"intent" is required', 400);

  const targetModel: TargetModel = body.targetModel ?? 'imagen-4-fast';
  const startTime = Date.now();
  const db = getDb();

  // ── Step 1: Gemini — intent → RenderTemplateFields ──────────────────────────
  let generatedFields: RenderTemplateFields;
  try {
    const raw = await generateSmartProfile(intent, { targetModel });
    generatedFields = raw as unknown as RenderTemplateFields;
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Smart template generation failed';
    return err(message, 502);
  }

  // ── Step 2: Persist template (create or update) ──────────────────────────────
  let templateId: string;
  let templateName: string;

  if (body.templateId) {
    const existing = await db.query.renderTemplates.findFirst({
      where: and(
        eq(renderTemplates.id, body.templateId),
        eq(renderTemplates.userId, authUser.userId),
      ),
    });
    if (!existing) return err('Template not found', 404);

    templateName = body.templateName ?? existing.name;
    templateId   = body.templateId;

    await db
      .update(renderTemplates)
      .set({ name: templateName, fields: generatedFields, updatedAt: new Date() })
      .where(eq(renderTemplates.id, templateId));
  } else {
    templateName = body.templateName ?? deriveTemplateName(intent);

    const [created] = await db
      .insert(renderTemplates)
      .values({ userId: authUser.userId, name: templateName, fields: generatedFields })
      .returning();

    templateId = created.id;
  }

  // ── Step 3: Create generation job ────────────────────────────────────────────
  const seed = typeof generatedFields.seed === 'number' ? generatedFields.seed : null;

  const [job] = await db
    .insert(generationJobs)
    .values({
      userId:         authUser.userId,
      profileId:      templateId,
      status:         'pending',
      fieldsSnapshot: generatedFields,
      negativePrompt: generatedFields.negativePrompt,
      seed,
    })
    .returning();

  const jobId = job.id;

  try {
    // ── Step 4: Orchestrate ───────────────────────────────────────────────────
    await db
      .update(generationJobs)
      .set({ status: 'compiling', updatedAt: new Date() })
      .where(eq(generationJobs.id, jobId));

    const orchestration = await orchestratePrompt({ fields: generatedFields, targetModel });

    if (orchestration.warnings.length) {
      console.warn(`[smartGenerate/${jobId}] Orchestration warnings:`, orchestration.warnings);
    }

    // ── Step 5: Generate image ────────────────────────────────────────────────
    await db
      .update(generationJobs)
      .set({
        status:         'generating',
        compiledPrompt: orchestration.finalPrompt,
        negativePrompt: orchestration.negativePrompt,
        updatedAt:      new Date(),
      })
      .where(eq(generationJobs.id, jobId));

    const { imageUrl, imageKey, imagenDurationMs } = await generateImage(
      orchestration.finalPrompt,
      {
        negativePrompt: orchestration.negativePrompt,
        aspectRatio:    orchestration.aspectRatio,
        metadata: {
          'template-id': templateId,
          'job-id':      jobId,
          'user-id':     authUser.userId,
          'mode':        'smart',
        },
      },
    );

    // ── Step 6: Mark completed ────────────────────────────────────────────────
    const durationMs = Date.now() - startTime;
    const [completed] = await db
      .update(generationJobs)
      .set({ status: 'completed', imageUrl, imageKey, durationMs, updatedAt: new Date() })
      .where(eq(generationJobs.id, jobId))
      .returning();

    return ok({
      templateId,
      templateName,
      jobId:           completed.id,
      status:          'completed',
      imageUrl:        completed.imageUrl,
      compiledPrompt:  completed.compiledPrompt,
      generatedFields,
      aiEnhanced:      orchestration.aiEnhanced,
      assembledPrompt: orchestration.assembledPrompt,
      seed:            completed.seed,
      warnings:        orchestration.warnings,
      durationMs:      completed.durationMs,
      imagenDurationMs,
    });
  } catch (error) {
    const isContentFilter = error instanceof ImagenContentFilterError;
    const message = error instanceof Error ? error.message : 'Generation failed';

    await db
      .update(generationJobs)
      .set({ status: 'failed', errorMessage: message, updatedAt: new Date() })
      .where(eq(generationJobs.id, jobId));

    return err(message, isContentFilter ? 422 : 500);
  }
};
