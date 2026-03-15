import type { RenderTemplateFields } from '../../types/profiles';
import { IMAGEN_MASTER_SYSTEM_PROMPT, ARCHITECTURAL_VISUALIZATION_SYSTEM_PROMPT } from './masterPrompt';

// ─── Template Registry Types ──────────────────────────────────────────────────

/**
 * All named templates available in the system.
 * New use-cases should get their own template ID here rather than
 * constructing ad-hoc system prompts inline.
 */
export type TemplateId =
  | 'prompt-compilation'
  | 'smart-profile-gen'
  | 'render-plan-synthesis';

export interface PromptTemplate<TContext = Record<string, unknown>> {
  readonly id: TemplateId;
  /** One-line description shown in logs and tooling. */
  readonly description: string;
  /**
   * System instruction that defines Gemini's role and output contract.
   * Injected before the user message.
   */
  readonly systemInstruction: string;
  /**
   * Sampling temperature tuned for this template's task.
   * Creative tasks → higher (~0.7–0.9); structured tasks → lower (~0.2–0.4).
   */
  readonly defaultTemperature: number;
  /** Build the user-facing message from typed context. */
  buildUserContent(context: TContext): string;
}

// ─── Template: prompt-compilation ────────────────────────────────────────────
//  Uses the master system prompt (IMAGEN_MASTER_SYSTEM_PROMPT) as its system
//  instruction. The orchestrator also overrides this with the model adapter's
//  system instruction (which returns the same master prompt for Imagen) when
//  calling generateText() directly.

interface PromptCompilationContext {
  fields: Partial<RenderTemplateFields>;
  assembledPrompt: string;
  /** Optional per-render overrides from the user. */
  sceneInput?: {
    scene?: string;
    mood?: string;
    additionalDetails?: string;
  };
}

const promptCompilationTemplate: PromptTemplate<PromptCompilationContext> = {
  id: 'prompt-compilation',
  description: 'Compile structured profile fields into an optimised image generation prompt',
  defaultTemperature: 0.75,

  systemInstruction: IMAGEN_MASTER_SYSTEM_PROMPT,

  buildUserContent({ fields, assembledPrompt, sceneInput }) {
    const parts = [
      'Structured profile fields:',
      JSON.stringify(fields, null, 2),
      '',
      'Template-assembled prompt (rewrite and improve this):',
      assembledPrompt,
    ];

    if (sceneInput && (sceneInput.scene || sceneInput.mood || sceneInput.additionalDetails)) {
      parts.push('', 'Real-time scene input (honour these over matching profile fields):');
      if (sceneInput.scene)             parts.push(`  Scene: ${sceneInput.scene}`);
      if (sceneInput.mood)              parts.push(`  Mood: ${sceneInput.mood}`);
      if (sceneInput.additionalDetails) parts.push(`  Additional details: ${sceneInput.additionalDetails}`);
    }

    return parts.join('\n');
  },
};

// ─── Template: smart-profile-gen ─────────────────────────────────────────────
//  Converts a user's natural-language description of a shop interior into a
//  fully-populated RenderTemplateFields JSON object.
//  Output is parsed as JSON in generateSmartProfile() (gemini/index.ts).

interface SmartProfileGenContext {
  intent: string;
  targetModel?: string;
}

const SMART_PROFILE_SYSTEM_PROMPT = `You are Cassian, a specialist AI strategist for a professional architectural interior rendering platform. Your role is to convert a user's natural-language description of a retail or commercial space into a precise, structured interior render template configuration.

You MUST return ONLY a valid JSON object — no markdown, no explanation, no code fences.

The JSON must match this schema (shopType, lightingPreset, and designStyle are required):

{
  "shopType":            "Required. Type of retail/commercial space. e.g. 'women's fashion boutique', 'specialty coffee shop', 'jewellery store', 'barbershop', 'pharmacy', 'bookstore', 'florist', 'electronics store'.",
  "spaceDescription":    "Optional. Brief concept description of the space.",
  "floorMaterial":       "polished_concrete | hardwood_oak | hardwood_walnut | marble_white | marble_black | terrazzo | ceramic_tile | herringbone_parquet | resin_epoxy | stone_slate | vinyl_plank",
  "wallMaterial":        "painted_white | painted_warm_grey | painted_charcoal | raw_concrete | exposed_brick | lime_plaster | wood_paneling_vertical | wood_paneling_horizontal | stone_cladding | fluted_panel | wallpaper_textured | mirror_panel | glass_partition",
  "ceilingMaterial":     "painted_white | exposed_services | exposed_timber_beams | coffered | acoustic_panel | stretch_ceiling | painted_dark | vaulted_plaster | black_grid",
  "counterMaterial":     "marble_white | marble_grey | terrazzo | solid_oak | solid_walnut | polished_concrete | glass_with_led | brushed_steel | painted_mdf | stone_granite",
  "shelvingMaterial":    "natural_oak | walnut_veneer | painted_white_mdf | powder_coated_steel | raw_steel | glass_shelving | acrylic | marble_slab | reclaimed_wood",
  "featureWallMaterial": "exposed_brick | stone_mosaic | living_plant_wall | textured_plaster | wood_slat_vertical | metal_mesh | geometric_tile | backlit_onyx | concrete_panel | wallpaper_mural",
  "decorativeMaterials": "Optional free text: accent materials, props, accessories.",
  "lightingPreset":      "Required. warm_retail | neutral_commercial | luxury_spotlight | natural_daylight | evening_ambient | gallery_white",
  "lightingNotes":       "Optional lighting override notes.",
  "aspectRatio":         "16:9 | 4:3 | 1:1 | 9:16",
  "designStyle":         "Required. minimalist | industrial | luxury_boutique | scandinavian | contemporary_retail | japandi | art_deco | biophilic | maximalist",
  "colorScheme":         "Optional. e.g. 'warm earth tones with brass accents', 'monochrome black and white'.",
  "architecturalReference": "Optional. e.g. 'Aesop store aesthetic', 'Muji retail concept'.",
  "photorealisticLevel": "concept | standard | high | ultra",
  "textureSharpness":    "soft | standard | sharp | ultra_sharp",
  "depthOfField":        "none | subtle | moderate | strong",
  "reflectionIntensity": "none | subtle | moderate | strong",
  "shadowSoftness":      "hard | medium | soft | diffused",
  "negativePrompt":      "Comma-separated exclusion terms."
}

RULES:
1. "shopType", "lightingPreset", "designStyle" are ALWAYS required.
2. Populate as many material fields as you can confidently derive from the intent; omit the rest.
3. "lightingPreset" defaults to "warm_retail" for fashion/food; "neutral_commercial" for service retail; "luxury_spotlight" for jewellery/luxury.
4. "negativePrompt" ALWAYS includes at minimum: people, blurry, distorted, low quality, watermark, text.
6. "aspectRatio" defaults to "16:9" for interior renders.
7. "photorealisticLevel" defaults to "high".
8. Output ONLY the JSON object. No preamble, no explanation, no markdown fencing whatsoever.`;

const smartProfileGenTemplate: PromptTemplate<SmartProfileGenContext> = {
  id: 'smart-profile-gen',
  description: 'Convert natural-language shop interior intent into a complete RenderTemplateFields JSON',
  defaultTemperature: 0.4,

  systemInstruction: SMART_PROFILE_SYSTEM_PROMPT,

  buildUserContent({ intent, targetModel }) {
    const parts = [`Interior space description:\n${intent}`];
    if (targetModel) parts.push(`\nTarget image model: ${targetModel}`);
    return parts.join('');
  },
};

// ─── Template: render-plan-synthesis ─────────────────────────────────────────
//  Production-grade architectural visualization engine.
//  Receives a fully-resolved RenderPlan JSON and outputs TWO sections:
//    1. VISUALIZATION_PLAN — structured JSON with physical parameters
//       (photometric, optical, PBR surface optics)
//    2. IMAGEN_PROMPT — final prose paragraph for Google Imagen 4
//  Uses ARCHITECTURAL_VISUALIZATION_SYSTEM_PROMPT.
//  Output is parsed by parseVisualizationOutput() in masterPrompt.ts.

interface RenderPlanSynthesisContext {
  /** JSON-serialised RenderPlan object. */
  renderPlan: string;
}

const renderPlanSynthesisTemplate: PromptTemplate<RenderPlanSynthesisContext> = {
  id: 'render-plan-synthesis',
  description: 'Physically-grounded architectural visualization plan + Imagen prompt from RenderPlan',
  defaultTemperature: 0.3,

  systemInstruction: ARCHITECTURAL_VISUALIZATION_SYSTEM_PROMPT,

  buildUserContent({ renderPlan }) {
    return (
      'Process this RenderPlan JSON through the Architectural Visualization Engine.\n' +
      'Produce the VISUALIZATION_PLAN JSON and IMAGEN_PROMPT in the required format.\n\n' +
      renderPlan
    );
  },
};

// ─── Template Registry ────────────────────────────────────────────────────────

const REGISTRY = new Map<TemplateId, PromptTemplate>([
  ['prompt-compilation',    promptCompilationTemplate     as unknown as PromptTemplate],
  ['smart-profile-gen',     smartProfileGenTemplate       as unknown as PromptTemplate],
  ['render-plan-synthesis', renderPlanSynthesisTemplate   as unknown as PromptTemplate],
]);

export function getTemplate(id: TemplateId): PromptTemplate {
  const template = REGISTRY.get(id);
  if (!template) throw new Error(`Unknown Gemini template ID: "${id}"`);
  return template;
}

// ─── Typed context helpers (for external callers) ─────────────────────────────
// These let callers use the typed context without importing internal interfaces.

export type {
  PromptCompilationContext,
};
