import type { ModelAdapter, ModelAdapterConfig } from './base';
import { IMAGEN_MASTER_SYSTEM_PROMPT } from '../../gemini/masterPrompt';

// ─── Quality Signal Detection ─────────────────────────────────────────────────

const QUALITY_SIGNALS = [
  'detailed', 'quality', 'cinematic', 'photorealistic', 'professional',
  '4k', '8k', 'ultra', 'award', 'render', 'hyperrealistic',
];

// ─── Markdown / Formatting Cleanup ───────────────────────────────────────────

const MARKDOWN_STRIP_RE = /(\*{1,3}|#{1,6}\s|`{1,3})/g;
const MULTI_SPACE_RE     = /\s{2,}/g;
const MULTI_NEWLINE_RE   = /\n+/g;

// ─── Imagen 4 Fast Adapter ────────────────────────────────────────────────────

/**
 * Model adapter for Google Imagen 4 Fast (imagen-4.0-fast-generate-001).
 *
 * Characteristics:
 * - Responds best to natural-language prose prompts, not keyword lists.
 * - Negative prompts are NOT supported (Imagen 4 API limitation).
 * - Prompt sweet-spot: 200–400 words / ~1600 chars. Hard cap applied at 2000.
 * - Quality signals should be present but not overdone.
 */
export class ImagenAdapter implements ModelAdapter {
  readonly name = 'imagen-4-fast';

  readonly config: ModelAdapterConfig = {
    maxPromptChars: 2000,
    supportsNegativePrompt: false,
    preferredPromptStyle: 'natural',
  };

  // ── formatPrompt ─────────────────────────────────────────────────────────────

  formatPrompt(prompt: string): string {
    // 1. Strip markdown artifacts that can bleed through from Gemini
    let out = prompt
      .replace(MARKDOWN_STRIP_RE, '')
      .replace(MULTI_NEWLINE_RE, ' ')
      .replace(MULTI_SPACE_RE, ' ')
      .trim();

    // 2. Ensure at least one quality signal is present
    const lower = out.toLowerCase();
    const hasQuality = QUALITY_SIGNALS.some((s) => lower.includes(s));
    if (!hasQuality) {
      out += ', highly detailed, professional quality';
    }

    // 3. Hard truncation at maxPromptChars (prefer cutting at a sentence boundary)
    if (out.length > this.config.maxPromptChars) {
      const truncated = out.substring(0, this.config.maxPromptChars);
      const lastSentence = truncated.lastIndexOf('.');
      out = lastSentence > this.config.maxPromptChars * 0.7
        ? truncated.substring(0, lastSentence + 1)
        : truncated.trimEnd() + '...';
    }

    return out;
  }

  // ── formatNegativePrompt ──────────────────────────────────────────────────────

  formatNegativePrompt(negativePrompt?: string): string | undefined {
    if (!negativePrompt?.trim()) return undefined;
    // Imagen works best with a clean comma-separated list for negative prompts.
    return negativePrompt
      .trim()
      .split(/[,\n]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .join(', ');
  }

  // ── buildSystemInstruction ────────────────────────────────────────────────────

  buildSystemInstruction(): string {
    return IMAGEN_MASTER_SYSTEM_PROMPT;
  }
}
