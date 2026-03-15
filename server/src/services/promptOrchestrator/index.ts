import type {
  OrchestrationRequest,
  OrchestrationResult,
  TargetModel,
} from './types';
import { validateInput } from './pipeline/validate';
import { assemblePrompt } from './pipeline/assemble';
import { analyzeLayout, getDefaultSpatialAnalysis } from './pipeline/layoutAnalyzer';
import { assembleRenderPlan } from './pipeline/renderPlanAssembler';
import { synthesizePrompt } from './pipeline/promptSynthesizer';
import { ImagenAdapter } from './adapters/imagenAdapter';
import type { ModelAdapter } from './adapters/base';

// ─── Adapter Registry ─────────────────────────────────────────────────────────

const ADAPTERS: Record<TargetModel, ModelAdapter> = {
  'imagen-4-fast': new ImagenAdapter(),
};

// ─── Main Orchestration Entry Point ───────────────────────────────────────────

/**
 * Architectural Render Orchestrator.
 *
 * Runs a 6-stage pipeline to produce a photorealistic interior render prompt:
 *
 *   Stage 1 — Validate:        Ensure required fields are present and valid.
 *   Stage 2 — Resolve Adapter: Select the target model's prompt adapter.
 *   Stage 3 — Analyze Layout:  Optional Gemini multimodal wireframe analysis.
 *                               Produces a SpatialAnalysis for spatial grounding.
 *   Stage 4 — Assemble Plan:   Deterministic RenderPlan construction from fields
 *                               + spatial context. Resolves all materials to PBR
 *                               specs. No AI calls; always reproducible.
 *   Stage 5 — Synthesize:      Gemini reads the full RenderPlan and synthesises
 *                               a coherent Imagen-optimised prompt string.
 *                               Falls back to a deterministic flat assembly if
 *                               Gemini is unavailable or quota-exhausted.
 *   Stage 6 — Format:          Model adapter formats the final prompt and
 *                               negative prompt for the specific target model.
 *
 * @throws if validation fails (errors array non-empty)
 * @returns OrchestrationResult with final prompt, render plan, and metadata
 *
 * @example
 * ```ts
 * const result = await orchestratePrompt({
 *   fields: template.fields,
 *   wireframeUrl: template.wireframeUrl,
 *   sceneInput: { scene: 'peak lunch hour with soft daylight', mood: 'warm and welcoming' },
 *   targetModel: 'imagen-4-fast',
 * });
 *
 * await generateImage(result.finalPrompt, result.negativePrompt, result.aspectRatio);
 * ```
 */
export async function orchestratePrompt(
  request: OrchestrationRequest,
): Promise<OrchestrationResult> {
  const { fields, wireframeUrl, sceneInput, targetModel, options = {} } = request;
  const warnings: string[] = [];

  // ── Stage 1: Validate ──────────────────────────────────────────────────────
  const validation = validateInput(fields, sceneInput);

  if (!validation.valid) {
    throw new Error(`Orchestration validation failed: ${validation.errors.join('; ')}`);
  }
  warnings.push(...validation.warnings);

  // ── Stage 2: Resolve Adapter ───────────────────────────────────────────────
  const adapter = ADAPTERS[targetModel];
  if (!adapter) {
    throw new Error(
      `Unknown target model "${targetModel}". Supported: ${Object.keys(ADAPTERS).join(', ')}`,
    );
  }

  // ── Stage 3: Analyze Layout (optional, graceful fallback) ──────────────────
  let spatialContext = getDefaultSpatialAnalysis();

  if (wireframeUrl && !options.skipLayoutAnalysis) {
    const { analysis, warning } = await analyzeLayout(wireframeUrl);
    spatialContext = analysis;
    if (warning) warnings.push(warning);
  }

  // ── Stage 4: Assemble Render Plan (deterministic, no AI) ───────────────────
  const renderPlan = assembleRenderPlan(fields, spatialContext, sceneInput);

  // ── Stage 5: Synthesize Prompt (Gemini, with deterministic fallback) ────────
  const {
    prompt: synthesisedPrompt,
    aiEnhanced,
    warning: synthesisWarning,
  } = await synthesizePrompt(
    renderPlan,
    adapter,
    options.skipAiEnhancement,
  );

  if (synthesisWarning) warnings.push(synthesisWarning);

  // ── Stage 5b: Keep the deterministic assembled prompt for the result ─────────
  // Clients can use assembledPrompt for debugging, A/B comparison, or as a
  // fallback when the AI-synthesised prompt is unavailable.
  const assembled = assemblePrompt(fields, sceneInput);

  // ── Stage 6: Model-Specific Formatting ────────────────────────────────────
  const formattedPrompt = adapter.formatPrompt(synthesisedPrompt);
  const negativePrompt  = adapter.formatNegativePrompt(fields.negativePrompt);
  const aspectRatio     = renderPlan.camera.aspectRatio;

  return {
    finalPrompt:    formattedPrompt,
    negativePrompt,
    aspectRatio,
    assembledPrompt: assembled.raw,
    aiEnhanced,
    renderPlan,
    warnings,
    model: targetModel,
  };
}

// ─── Re-exports for convenience ───────────────────────────────────────────────

export type {
  OrchestrationRequest,
  OrchestrationResult,
  SceneInput,
  TargetModel,
  RenderPlan,
  SpatialAnalysis,
  PBRMaterialSpec,
} from './types';
