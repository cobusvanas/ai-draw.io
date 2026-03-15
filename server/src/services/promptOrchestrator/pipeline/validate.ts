import type { RenderTemplateFields } from '../../../types/profiles';
import type { SceneInput, ValidationResult } from '../types';

// ─── Constants ────────────────────────────────────────────────────────────────

const VALID_ASPECT_RATIOS = new Set(['1:1', '16:9', '9:16', '4:3']);

const VALID_LIGHTING_PRESETS = new Set([
  'warm_retail', 'neutral_commercial', 'luxury_spotlight',
  'natural_daylight', 'evening_ambient', 'gallery_white',
]);


const VALID_DESIGN_STYLES = new Set([
  'minimalist', 'industrial', 'luxury_boutique', 'scandinavian',
  'contemporary_retail', 'japandi', 'art_deco', 'biophilic', 'maximalist',
]);

// ─── Main Validation Function ─────────────────────────────────────────────────

/**
 * Stage 1 of the orchestration pipeline.
 * Validates the incoming RenderTemplateFields before any processing.
 * Errors are fatal (orchestration will throw).
 * Warnings are non-fatal (passed through to OrchestrationResult.warnings).
 */
export function validateInput(
  fields: Partial<RenderTemplateFields>,
  sceneInput?: SceneInput,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // ── Required fields ───────────────────────────────────────────────────────

  if (!fields.shopType?.trim()) {
    errors.push('`shopType` is required and cannot be empty');
  }

  if (!fields.lightingPreset) {
    errors.push('`lightingPreset` is required');
  } else if (!VALID_LIGHTING_PRESETS.has(fields.lightingPreset)) {
    errors.push(`lightingPreset "${fields.lightingPreset}" is not a valid preset`);
  }

  if (!fields.designStyle) {
    errors.push('`designStyle` is required');
  } else if (!VALID_DESIGN_STYLES.has(fields.designStyle)) {
    errors.push(`designStyle "${fields.designStyle}" is not a valid style`);
  }

  // ── Aspect ratio ──────────────────────────────────────────────────────────

  if (fields.aspectRatio && !VALID_ASPECT_RATIOS.has(fields.aspectRatio)) {
    errors.push(
      `aspectRatio "${fields.aspectRatio}" is not supported. Valid: ${[...VALID_ASPECT_RATIOS].join(', ')}`,
    );
  }

  // ── Seed range ────────────────────────────────────────────────────────────

  if (fields.seed != null) {
    if (!Number.isInteger(fields.seed) || fields.seed < 0 || fields.seed > 2_147_483_647) {
      warnings.push('seed must be a positive integer ≤ 2,147,483,647 — value will be ignored if out of range');
    }
  }

  // ── Negative prompt length ────────────────────────────────────────────────

  if (fields.negativePrompt && fields.negativePrompt.length > 800) {
    warnings.push(
      `negativePrompt (${fields.negativePrompt.length} chars) exceeds 800 — Imagen may truncate it`,
    );
  }

  // ── Shop type length ──────────────────────────────────────────────────────

  if (fields.shopType && fields.shopType.length > 200) {
    warnings.push('shopType is very long — consider keeping it under 200 characters for best results');
  }

  // ── Scene input ───────────────────────────────────────────────────────────

  if (sceneInput?.scene && sceneInput.scene.length > 500) {
    warnings.push('scene override description exceeds 500 characters — consider trimming');
  }

  return { valid: errors.length === 0, errors, warnings };
}
