import type { RenderPlan } from '../types';
import type { ModelAdapter } from '../adapters/base';
import {
  generateWithTemplate,
  generateText,
  parsePromptOutput,
  parseVisualizationOutput,
} from '../../gemini';

// ─── Render-Quality Token Lookup ──────────────────────────────────────────────
// These are appended to the deterministic fallback prompt when AI synthesis
// is unavailable. They mirror the tokens from assemble.ts.

const PHOTOREALISM_TOKENS: Record<string, string> = {
  concept:  'architectural concept render quality with clear spatial intent',
  standard: 'photorealistic architectural visualisation, professional quality',
  high:     'high-fidelity photorealistic render with accurate material representation',
  ultra:    'ultra-photorealistic CGI render indistinguishable from professional architectural photography',
};

const TEXTURE_TOKENS: Record<string, string> = {
  soft:        'soft texture rendering',
  standard:    'accurate surface texture detail',
  sharp:       'crisp sharp surface texture and material detail',
  ultra_sharp: 'ultra-sharp 8K surface texture resolution',
};

const DOF_TOKENS: Record<string, string> = {
  none:     '',
  subtle:   'subtle depth of field with gentle background softening',
  moderate: 'moderate depth of field separating foreground from background',
  strong:   'strong cinematic depth of field with pronounced background blur',
};

const REFLECTION_TOKENS: Record<string, string> = {
  none:     '',
  subtle:   'subtle surface reflections',
  moderate: 'accurate mid-level surface reflectivity and specular highlights',
  strong:   'strong mirror-like surface reflections with accurate ray-traced clarity',
};

const SHADOW_TOKENS: Record<string, string> = {
  hard:     'hard-edged architectural shadows',
  medium:   'medium-soft shadows with natural penumbra',
  soft:     'soft diffused shadows blending gently into lit surfaces',
  diffused: 'fully diffused shadowless ambient lighting',
};

// ─── Prompt Synthesizer ───────────────────────────────────────────────────────

/**
 * Stage 5 of the orchestration pipeline.
 *
 * Takes the structured `RenderPlan` and produces a final Imagen-ready prompt.
 *
 * Two modes:
 *
 * **AI synthesis (default):**
 * Serialises the full `RenderPlan` as JSON and sends it to Gemini via the
 * `render-plan-synthesis` template. Gemini reads the resolved material specs,
 * PBR light interactions, spatial context, camera description, and style
 * language — then synthesises them into coherent architectural prose optimised
 * for Imagen. This is the primary mode for production renders.
 *
 * **Deterministic fallback:**
 * When `skipAiSynthesis` is true, or when the Gemini call fails, falls back
 * to assembling a flat concatenation of the plan's key Imagen phrases. Less
 * fluent than AI synthesis, but always available and fully reproducible.
 *
 * @param plan             The assembled render plan from Stage 4.
 * @param adapter          Model adapter providing the system instruction override.
 * @param skipAiSynthesis  Skip Gemini and use deterministic fallback directly.
 * @param timeoutMs        Gemini request timeout. @default 22_000
 *
 * @returns `{ prompt, aiEnhanced, warning? }`
 */
export async function synthesizePrompt(
  plan: RenderPlan,
  adapter: ModelAdapter,
  skipAiSynthesis = false,
  timeoutMs = 22_000,
): Promise<{ prompt: string; aiEnhanced: boolean; warning?: string }> {
  if (!skipAiSynthesis) {
    try {
      const synthesised = await synthesizeWithGemini(plan, adapter, timeoutMs);
      return { prompt: synthesised, aiEnhanced: true };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      const fallback = buildDeterministicPrompt(plan);
      return {
        prompt: fallback,
        aiEnhanced: false,
        warning: `Prompt synthesis failed — using deterministic fallback. Reason: ${reason}`,
      };
    }
  }

  return { prompt: buildDeterministicPrompt(plan), aiEnhanced: false };
}

// ─── Gemini Synthesis ─────────────────────────────────────────────────────────

async function synthesizeWithGemini(
  plan: RenderPlan,
  adapter: ModelAdapter,
  timeoutMs: number,
): Promise<string> {
  const planJson = JSON.stringify(plan, null, 2);

  // If the adapter provides its own system instruction (legacy master prompt path),
  // use that instruction and parse the FINAL_PROMPT: / PROMPT_SEGMENTS: format.
  const adapterInstruction = adapter.buildSystemInstruction();
  if (adapterInstruction) {
    const raw = await generateText(
      adapterInstruction,
      `Synthesise this architectural render plan into a final Imagen prompt:\n\n${planJson}`,
      { temperature: 0.65, timeoutMs, maxRetries: 2 },
    );
    return parsePromptOutput(raw).finalPrompt;
  }

  // Use the architectural visualization engine template (primary path).
  // generateWithTemplate returns the raw Gemini response string.
  // Output format: VISUALIZATION_PLAN JSON + IMAGEN_PROMPT prose.
  const raw = await generateWithTemplate(
    'render-plan-synthesis',
    { renderPlan: planJson },
    { temperature: 0.3, timeoutMs, maxRetries: 2 },
  );

  const parsed = parseVisualizationOutput(raw);

  if (!parsed.fullyParsed) {
    console.warn(
      '[promptSynthesizer] Visualization output partially parsed — ' +
      `visualizationPlan: ${parsed.visualizationPlan ? 'ok' : 'missing'}, ` +
      `imagenPrompt: ${parsed.imagenPrompt.length > 0 ? 'ok' : 'missing'}`,
    );
  }

  return parsed.imagenPrompt;
}

// ─── Deterministic Fallback ───────────────────────────────────────────────────

/**
 * Builds a deterministic prompt directly from the plan's pre-resolved Imagen
 * phrases. Output is always reproducible from the same plan inputs.
 *
 * Ordering: space → style → materials → lighting → camera → render controls.
 */
function buildDeterministicPrompt(plan: RenderPlan): string {
  const parts: string[] = [];

  // Space
  const spaceBase = plan.spaceType || 'interior space';
  const spaceDesc = plan.spaceDescription
    ? `${spaceBase} — ${plan.spaceDescription}`
    : spaceBase;
  parts.push(`Interior of a ${spaceDesc}`);

  // Spatial context (if wireframe-derived)
  if (plan.spatialContext.hasWireframe && plan.spatialContext.layoutNotes) {
    parts.push(plan.spatialContext.layoutNotes);
  }

  // Style
  if (plan.style) {
    parts.push(plan.style.imagenDescription);
    if (plan.style.colourScheme) parts.push(`colour scheme: ${plan.style.colourScheme}`);
    if (plan.style.architecturalReference) {
      parts.push(`referencing the aesthetic of ${plan.style.architecturalReference}`);
    }
  }

  // Materials
  const matPhrases: string[] = [];
  if (plan.materials.floor)      matPhrases.push(plan.materials.floor.imagenPhrase);
  if (plan.materials.walls)      matPhrases.push(plan.materials.walls.imagenPhrase);
  if (plan.materials.ceiling)    matPhrases.push(plan.materials.ceiling.imagenPhrase);
  if (matPhrases.length)         parts.push(matPhrases.join('; '));

  const fixturePhrases: string[] = [];
  if (plan.materials.counter)    fixturePhrases.push(plan.materials.counter.imagenPhrase);
  if (plan.materials.shelving)   fixturePhrases.push(plan.materials.shelving.imagenPhrase);
  if (plan.materials.featureWall) fixturePhrases.push(plan.materials.featureWall.imagenPhrase);
  if (plan.materials.decorativeNotes) {
    fixturePhrases.push(`decorative elements: ${plan.materials.decorativeNotes}`);
  }
  if (fixturePhrases.length) parts.push(fixturePhrases.join('; '));

  // Lighting
  parts.push(plan.lighting.imagenDescription);
  if (plan.lighting.notes) parts.push(plan.lighting.notes);

  // Camera
  parts.push(plan.camera.imagenDescription);

  // Scene overrides
  if (plan.sceneOverrides?.scene)             parts.push(plan.sceneOverrides.scene);
  if (plan.sceneOverrides?.mood)              parts.push(`${plan.sceneOverrides.mood} atmosphere`);
  if (plan.sceneOverrides?.additionalDetails) parts.push(plan.sceneOverrides.additionalDetails);

  // Render controls
  const renderParts: string[] = [];
  const rc = plan.renderControls;
  if (rc.depthOfField        && rc.depthOfField        !== 'none') renderParts.push(DOF_TOKENS[rc.depthOfField]        ?? '');
  if (rc.reflectionIntensity && rc.reflectionIntensity !== 'none') renderParts.push(REFLECTION_TOKENS[rc.reflectionIntensity] ?? '');
  if (rc.shadowSoftness)   renderParts.push(SHADOW_TOKENS[rc.shadowSoftness]   ?? '');
  if (renderParts.length)  parts.push(renderParts.filter(Boolean).join(', '));

  // Quality signals
  const qualParts: string[] = [];
  if (rc.photorealisticLevel) qualParts.push(PHOTOREALISM_TOKENS[rc.photorealisticLevel] ?? '');
  if (rc.textureSharpness)    qualParts.push(TEXTURE_TOKENS[rc.textureSharpness]         ?? '');
  if (!qualParts.length)      qualParts.push('photorealistic architectural visualisation, professional quality');
  parts.push(qualParts.filter(Boolean).join(', '));

  // Seed reproducibility marker
  if (plan.seed != null) {
    parts.push(`rendered with fixed seed ${plan.seed} for exact reproducibility`);
  }

  return parts.filter(Boolean).join('. ');
}
