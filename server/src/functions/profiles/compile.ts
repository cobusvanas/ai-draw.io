/**
 * POST /profiles/{id}/compile
 *
 * Runs the prompt orchestration pipeline (all 6 stages) but does NOT
 * generate an image. Returns the compiled prompt and render plan so the
 * client can show a preview for the user to review before committing to
 * a full Gemini image generation.
 */
import type { APIGatewayProxyHandler } from 'aws-lambda';
import { and, eq } from 'drizzle-orm';
import { loadSecrets } from '../../utils/secretsManager';
import { getDb } from '../../db';
import { renderTemplates } from '../../db/schema';
import { getAuthUser } from '../../middleware/auth';
import { ok, err } from '../../utils/response';
import { orchestratePrompt } from '../../services/promptOrchestrator';
import type { SceneInput, TargetModel } from '../../services/promptOrchestrator';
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
    };
  } = event.body ? JSON.parse(event.body) : {};

  const targetModel: TargetModel = body.targetModel ?? 'imagen-4-fast';

  const db = getDb();

  const template = await db.query.renderTemplates.findFirst({
    where: and(eq(renderTemplates.id, templateId), eq(renderTemplates.userId, authUser.userId)),
  });

  if (!template) return err('Template not found', 404);

  if (!template.wireframeUrl) return err('A wireframe image is required before compiling a render prompt', 422);

  const fields = template.fields as RenderTemplateFields;
  if (!fields?.shopType?.trim()) return err('Template is missing required field: shopType');
  if (!fields?.lightingPreset)   return err('Template is missing required field: lightingPreset');
  if (!fields?.designStyle)      return err('Template is missing required field: designStyle');

  try {
    const orchestration = await orchestratePrompt({
      fields,
      wireframeUrl: template.wireframeUrl ?? undefined,
      sceneInput:   body.sceneInput,
      targetModel,
      options:      body.options,
    });

    return ok({
      compiledPrompt:  orchestration.finalPrompt,
      assembledPrompt: orchestration.assembledPrompt,
      negativePrompt:  orchestration.negativePrompt,
      aspectRatio:     orchestration.aspectRatio,
      renderPlan:      orchestration.renderPlan,
      aiEnhanced:      orchestration.aiEnhanced,
      warnings:        orchestration.warnings,
      wireframeUrl:    template.wireframeUrl ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Prompt compilation failed';
    return err(message, 500);
  }
};
