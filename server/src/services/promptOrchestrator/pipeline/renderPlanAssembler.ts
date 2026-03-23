import type { RenderTemplateFields, LightingPreset, DesignStyle } from '../../../types/profiles';
import type { RenderPlan, RenderPlanMaterials, SpatialAnalysis, SceneInput } from '../types';
import {
  resolveFloorMaterial,
  resolveWallMaterial,
  resolveCeilingMaterial,
  resolveCounterMaterial,
  resolveShelvingMaterial,
  resolveFeatureWallMaterial,
} from './materialResolver';

// ─── Lighting Metadata ────────────────────────────────────────────────────────

interface LightingMeta {
  imagenDescription: string;
  colourTemperature: string;
}

const LIGHTING_META: Record<LightingPreset, LightingMeta> = {
  warm_retail: {
    imagenDescription:
      'bathed in warm retail lighting at 3000–3500K, casting an inviting amber glow across merchandise ' +
      'and creating comfortable shadow gradients on surfaces',
    colourTemperature: '3000–3500K',
  },
  neutral_commercial: {
    imagenDescription:
      'illuminated by neutral 4000K commercial LED lighting with even, balanced illumination ' +
      'across the full retail floor and display areas',
    colourTemperature: '4000K',
  },
  luxury_spotlight: {
    imagenDescription:
      'dramatically lit with tight beam accent spotlights picking out key display objects from a dark ' +
      'ambient surround, creating strong contrast between illuminated focal points and deep shadow zones',
    colourTemperature: '2800–3200K accent',
  },
  natural_daylight: {
    imagenDescription:
      'flooded with bright natural daylight at 5500K streaming through large storefront glazing, ' +
      'casting crisp architectural shadows from structural elements across the floor',
    colourTemperature: '5500K',
  },
  evening_ambient: {
    imagenDescription:
      'softly lit with warm evening ambient lighting at 2700K, layered accent lights creating intimate ' +
      'pools of warmth, the darkening sky visible through glazing adding atmospheric depth',
    colourTemperature: '2700K',
  },
  gallery_white: {
    imagenDescription:
      'illuminated with museum-quality gallery lighting at 4500K providing an even, shadow-free white ' +
      'wash across all surfaces, optimised for displaying products and materials at their truest colour',
    colourTemperature: '4500K',
  },
};

// ─── Design Style Metadata ────────────────────────────────────────────────────

const STYLE_DESCRIPTIONS: Record<DesignStyle, string> = {
  minimalist:
    'minimalist design language with clean geometric lines, a restrained monochromatic material palette, ' +
    'generous negative space, and precise millwork detailing',
  industrial:
    'industrial aesthetic with raw exposed materials, visible structural steel, Edison-bulb pendant ' +
    'lighting, metal fixtures, and an urban warehouse character',
  luxury_boutique:
    'luxury boutique interior with premium bespoke finishes, custom millwork joinery, refined proportions, ' +
    'soft uplighting, and an atmosphere of exclusivity and calm sophistication',
  scandinavian:
    'Scandinavian design with an emphasis on natural light, honest organic materials, functional simplicity, ' +
    'warm neutral tones, and understated hand-crafted quality',
  contemporary_retail:
    'clean contemporary retail design with efficient display systems, modern brand presentation, ' +
    'commercial-grade material quality, and an open approachable floor plan',
  japandi:
    'Japandi interior fusing Japanese minimalism with Scandinavian warmth, wabi-sabi textural surfaces, ' +
    'natural materials in muted earth tones, and a serene meditative restraint',
  art_deco:
    'Art Deco inspired interior with bold geometric symmetry, metallic gold and black accents, ' +
    'rich jewel-tone colours, stepped moulding profiles, and glamorous detailing',
  biophilic:
    'biophilic design integrating abundant living plants, natural stone and timber, organic curved forms, ' +
    'and a strong sensory connection to the natural world within the retail environment',
  maximalist:
    'maximalist design with bold saturated colours, layered eclectic patterns, richly textured surfaces, ' +
    'abundant decorative objects, and an exuberant celebratory visual energy',
};

// ─── Render Plan Assembler ────────────────────────────────────────────────────

/**
 * Stage 4 of the orchestration pipeline.
 *
 * Deterministically constructs a structured `RenderPlan` from validated
 * template fields, the spatial analysis result (from Stage 3), and optional
 * scene overrides. No AI calls are made here — same inputs always produce
 * the same plan. This makes it safe to log, cache, and diff across renders.
 *
 * The assembled plan:
 *  1. Serves as input to the Gemini prompt synthesizer (Stage 5).
 *  2. Is included verbatim in the OrchestrationResult for client inspection.
 *  3. Can be serialised to JSON for storage alongside the generation job.
 */
export function assembleRenderPlan(
  fields: Partial<RenderTemplateFields>,
  spatialContext: SpatialAnalysis,
  sceneInput?: SceneInput,
): RenderPlan {
  // ── Material resolution ────────────────────────────────────────────────────
  const materials: RenderPlanMaterials = {};

  if (fields.floorMaterial)        materials.floor       = resolveFloorMaterial(fields.floorMaterial);
  if (fields.wallMaterial)         materials.walls       = resolveWallMaterial(fields.wallMaterial);
  if (fields.ceilingMaterial)      materials.ceiling     = resolveCeilingMaterial(fields.ceilingMaterial);
  if (fields.counterMaterial)      materials.counter     = resolveCounterMaterial(fields.counterMaterial);
  if (fields.shelvingMaterial)     materials.shelving    = resolveShelvingMaterial(fields.shelvingMaterial);
  if (fields.featureWallMaterial)  materials.featureWall = resolveFeatureWallMaterial(fields.featureWallMaterial);
  if (fields.decorativeMaterials?.trim()) {
    materials.decorativeNotes = fields.decorativeMaterials.trim();
  }

  // ── Lighting ───────────────────────────────────────────────────────────────
  const lightingPreset = fields.lightingPreset!;
  const lightingMeta   = LIGHTING_META[lightingPreset];

  // ── Camera ─────────────────────────────────────────────────────────────────
  // Camera angle is always derived from the uploaded wireframe.
  const aspectRatio = normalizeAspectRatio(fields.aspectRatio);

  // ── Design Style ───────────────────────────────────────────────────────────
  const designStyle = fields.designStyle ?? null;

  // ── Render Controls ────────────────────────────────────────────────────────
  const renderControls: RenderPlan['renderControls'] = {};
  if (fields.photorealisticLevel) renderControls.photorealisticLevel = fields.photorealisticLevel;
  if (fields.textureSharpness)    renderControls.textureSharpness    = fields.textureSharpness;
  if (fields.depthOfField)        renderControls.depthOfField        = fields.depthOfField;
  if (fields.reflectionIntensity) renderControls.reflectionIntensity = fields.reflectionIntensity;
  if (fields.shadowSoftness)      renderControls.shadowSoftness      = fields.shadowSoftness;

  // ── Assemble Plan ──────────────────────────────────────────────────────────
  const plan: RenderPlan = {
    version: '1.0',
    ...(fields.shopType?.trim() ? { spaceType: fields.shopType.trim() } : {}),
    ...(fields.spaceDescription?.trim() ? { spaceDescription: fields.spaceDescription.trim() } : {}),
    spatialContext,
    materials,
    lighting: {
      preset: lightingPreset,
      imagenDescription: lightingMeta.imagenDescription,
      colourTemperature: lightingMeta.colourTemperature,
      ...(fields.lightingNotes?.trim() ? { notes: fields.lightingNotes.trim() } : {}),
    },
    camera: {
      preset: 'wireframe_defined',
      imagenDescription:
        'Camera angle, perspective, and composition are defined by the uploaded wireframe layout. ' +
        'Match the exact viewing angle, vanishing points, framing, and spatial depth shown in the ' +
        'wireframe image. Do not reinterpret or reframe the composition — render from precisely ' +
        'the same viewpoint as depicted.',
      aspectRatio,
    },
    ...(designStyle ? {
      style: {
        designStyle,
        imagenDescription: STYLE_DESCRIPTIONS[designStyle],
        ...(fields.colorScheme?.trim()            ? { colourScheme:          fields.colorScheme.trim()            } : {}),
        ...(fields.architecturalReference?.trim() ? { architecturalReference: fields.architecturalReference.trim() } : {}),
      },
    } : {}),
    renderControls,
    ...(fields.seed !== undefined ? { seed: fields.seed } : {}),
    ...(sceneInput ? { sceneOverrides: sceneInput } : {}),
    compiledAt: new Date().toISOString(),
  };

  return plan;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SUPPORTED_RATIOS = new Set(['1:1', '16:9', '9:16', '4:3']);

function normalizeAspectRatio(ratio?: string): string {
  if (ratio && SUPPORTED_RATIOS.has(ratio)) return ratio;
  return '16:9';
}
