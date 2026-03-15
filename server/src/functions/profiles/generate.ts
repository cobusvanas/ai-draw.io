import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { renderTemplates, generationJobs } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';
import { orchestratePrompt } from '../../services/promptOrchestrator';
import type { SceneInput, TargetModel, OrchestrationResult } from '../../services/promptOrchestrator';
import { ImagenContentFilterError } from '../../services/imagen';
import {
  generateImageWithGemini,
  GeminiImageContentFilterError,
} from '../../services/gemini/imageGenerator';
import type { RenderTemplateFields } from '../../types/profiles';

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

  const body: {
    targetModel?: TargetModel;
    sceneInput?: SceneInput;
    options?: {
      skipAiEnhancement?: boolean;
      skipLayoutAnalysis?: boolean;
      skipConditioning?: boolean;
    };
    seed?: number | null;
    /**
     * Pre-compiled orchestration data from a prior /compile call.
     * When provided the entire orchestration pipeline is skipped — no
     * Gemini calls for spatial analysis or prompt synthesis are made.
     * The image is generated directly from the supplied prompt.
     */
    previewData?: {
      compiledPrompt:  string;
      assembledPrompt: string | null;
      negativePrompt:  string | null;
      aspectRatio:     string;
      renderPlan:      Record<string, unknown>;
      aiEnhanced:      boolean;
      warnings:        string[];
    };
  } = event.body ? JSON.parse(event.body) : {};

  const targetModel: TargetModel = body.targetModel ?? 'imagen-4-fast';

  const db = getDb();

  const template = await db.query.renderTemplates.findFirst({
    where: and(eq(renderTemplates.id, templateId), eq(renderTemplates.userId, authUser.userId)),
  });

  if (!template) return err('Template not found', 404);

  if (!template.wireframeUrl) return err('A wireframe image is required before generating a render', 422);

  const fields = template.fields as RenderTemplateFields;
  if (!fields?.shopType?.trim()) return err('Template is missing required field: shopType');
  if (!fields?.lightingPreset)   return err('Template is missing required field: lightingPreset');
  if (!fields?.designStyle)      return err('Template is missing required field: designStyle');

  const startTime = Date.now();

  const seed: number | null =
    'seed' in body ? (typeof body.seed === 'number' ? body.seed : null)
    : typeof fields.seed === 'number' ? fields.seed
    : null;

  const [job] = await db
    .insert(generationJobs)
    .values({
      userId:         authUser.userId,
      profileId:      templateId,
      status:         'pending',
      fieldsSnapshot: fields,
      negativePrompt: fields.negativePrompt,
      seed,
    })
    .returning();

  const jobId = job.id;

  try {
    // ── Step 1: Resolve orchestration ─────────────────────────────────────────
    // If the client already ran /compile and confirmed the prompt, reuse that
    // result directly — no Gemini calls for spatial analysis or prompt synthesis.
    // Otherwise fall back to running the full orchestration pipeline.
    let orchestration: Pick<
      OrchestrationResult,
      'finalPrompt' | 'negativePrompt' | 'aspectRatio' | 'renderPlan' | 'aiEnhanced' | 'assembledPrompt' | 'warnings'
    >;

    if (body.previewData) {
      console.info(`[generate/${jobId}] Reusing pre-compiled prompt from /compile — skipping orchestration`);
      orchestration = {
        finalPrompt:    body.previewData.compiledPrompt,
        assembledPrompt: body.previewData.assembledPrompt,
        negativePrompt: body.previewData.negativePrompt,
        aspectRatio:    body.previewData.aspectRatio,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        renderPlan:     body.previewData.renderPlan as any,
        aiEnhanced:     body.previewData.aiEnhanced,
        warnings:       body.previewData.warnings,
      };
    } else {
      await db
        .update(generationJobs)
        .set({ status: 'compiling', updatedAt: new Date() })
        .where(eq(generationJobs.id, jobId));

      orchestration = await orchestratePrompt({
        fields,
        wireframeUrl: template.wireframeUrl ?? undefined,
        sceneInput:   body.sceneInput,
        targetModel,
        options:      body.options,
      });

      if (orchestration.warnings.length) {
        console.warn(`[generate/${jobId}] Orchestration warnings:`, orchestration.warnings);
      }
    }

    // ── Step 2: Generate image via Gemini 2.5 Flash ───────────────────────────
    const renderPlan        = orchestration.renderPlan;
    const renderPlanVersion = renderPlan.version as string | undefined;
    const materialMapping   = renderPlan.materials;

    await db
      .update(generationJobs)
      .set({
        status:         'generating',
        compiledPrompt: orchestration.finalPrompt,
        negativePrompt: orchestration.negativePrompt,
        updatedAt:      new Date(),
      })
      .where(eq(generationJobs.id, jobId));

    const skipConditioning = body.options?.skipConditioning ?? false;
    const wireframeForGen  = skipConditioning ? null : (template.wireframeUrl ?? null);

    const {
      imageUrl,
      imageKey,
      durationMs: imagenDurationMs,
      conditioned,
    } = await generateImageWithGemini(
      orchestration.finalPrompt,
      {
        wireframeUrl: wireframeForGen,
        aspectRatio:  orchestration.aspectRatio,
        metadata: {
          'template-id':         templateId,
          'job-id':              jobId,
          'user-id':             authUser.userId,
          'prompt-source':       body.previewData ? 'preview' : 'orchestrated',
          ...(renderPlanVersion ? { 'render-plan-version': renderPlanVersion } : {}),
          ...(seed != null ? { 'seed': String(seed) } : {}),
        },
      },
    );

    // ── Step 3: Mark completed ─────────────────────────────────────────────────
    const durationMs = Date.now() - startTime;
    const [completed] = await db
      .update(generationJobs)
      .set({
        status:            'completed',
        imageUrl,
        imageKey,
        durationMs,
        renderPlanVersion,
        materialMapping,
        updatedAt:         new Date(),
      })
      .where(eq(generationJobs.id, jobId))
      .returning();

    return ok({
      jobId:             completed.id,
      status:            'completed',
      imageUrl:          completed.imageUrl,
      compiledPrompt:    completed.compiledPrompt,
      aiEnhanced:        orchestration.aiEnhanced,
      assembledPrompt:   orchestration.assembledPrompt,
      renderPlan,
      renderPlanVersion,
      materialMapping,
      conditioned,
      seed:              completed.seed,
      warnings:          orchestration.warnings,
      durationMs:        completed.durationMs,
      imagenDurationMs,
    });
  } catch (error) {
    const isContentFilter = error instanceof ImagenContentFilterError || error instanceof GeminiImageContentFilterError;
    const message = error instanceof Error ? error.message : 'Generation failed';

    await db
      .update(generationJobs)
      .set({ status: 'failed', errorMessage: message, updatedAt: new Date() })
      .where(eq(generationJobs.id, jobId));

    return err(message, isContentFilter ? 422 : 500);
  }
};
