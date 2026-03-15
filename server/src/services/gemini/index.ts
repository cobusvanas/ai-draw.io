import type { RenderTemplateFields } from '../../types/profiles';
import { callGemini, type GeminiRawCallOptions } from './client';
import { withRetry, type RetryOptions } from './retry';
import { getTemplate, type TemplateId } from './templates';
import { parsePromptOutput } from './masterPrompt';

// ─── Public Call Options ──────────────────────────────────────────────────────

export interface GeminiCallOptions {
  /** Gemini model to invoke. @default 'gemini-2.5-flash' */
  model?: string;
  /**
   * Per-request timeout in milliseconds.
   * Requests that exceed this are retried (up to maxRetries).
   * @default 25_000
   */
  timeoutMs?: number;
  /** Sampling temperature for this specific call. Overrides template default. */
  temperature?: number;
  /**
   * Total retry attempts (1 = no retry, 3 = 2 retries after initial failure).
   * @default 3
   */
  maxRetries?: number;
  /** Base delay for exponential backoff. @default 600 */
  baseDelayMs?: number;
}

// ─── Low-Level API ────────────────────────────────────────────────────────────

/**
 * Execute a single Gemini call with retry + timeout.
 *
 * Use this when you need full control over the system instruction and user
 * content (e.g. from a model adapter). For named use-cases, prefer
 * `generateWithTemplate`.
 *
 * @example
 * ```ts
 * const prompt = await generateText(
 *   adapter.buildSystemInstruction(),
 *   `Fields:\n${JSON.stringify(fields)}\n\nAssembled:\n${assembled}`,
 *   { timeoutMs: 20_000, maxRetries: 2 },
 * );
 * ```
 */
export async function generateText(
  systemInstruction: string,
  userContent: string,
  options: GeminiCallOptions = {},
): Promise<string> {
  const { maxRetries, baseDelayMs, ...callOpts } = options;

  const rawOpts: GeminiRawCallOptions = {
    ...callOpts,
    systemInstruction,
  };

  const retryOpts: Partial<RetryOptions> = {
    ...(maxRetries  !== undefined ? { maxAttempts: maxRetries  } : {}),
    ...(baseDelayMs !== undefined ? { baseDelayMs }              : {}),
  };

  return withRetry(
    () => callGemini(userContent, rawOpts),
    retryOpts,
  );
}

// ─── Template-Based API ───────────────────────────────────────────────────────

/**
 * Invoke a named template from the template registry with typed context.
 *
 * The template provides the system instruction and user-content builder.
 * Options override the template's defaults (e.g. temperature).
 *
 * @example
 * ```ts
 * // Synthesize an interior render prompt
 * const prompt = await generateWithTemplate('render-plan-synthesis', {
 *   renderPlan: JSON.stringify(plan),
 * });
 * ```
 */
export async function generateWithTemplate(
  templateId: TemplateId,
  context: Record<string, unknown>,
  options: GeminiCallOptions = {},
): Promise<string> {
  const template = getTemplate(templateId);

  const { maxRetries, baseDelayMs, temperature, ...callOpts } = options;

  const rawOpts: GeminiRawCallOptions = {
    ...callOpts,
    systemInstruction: template.systemInstruction,
    temperature: temperature ?? template.defaultTemperature,
  };

  const retryOpts: Partial<RetryOptions> = {
    ...(maxRetries  !== undefined ? { maxAttempts: maxRetries } : {}),
    ...(baseDelayMs !== undefined ? { baseDelayMs }             : {}),
  };

  return withRetry(
    () => callGemini(template.buildUserContent(context), rawOpts),
    retryOpts,
  );
}

// ─── Typed High-Level Helpers ─────────────────────────────────────────────────

/**
 * Compile structured profile fields into a model-ready image prompt.
 *
 * This is the primary integration point for the prompt orchestrator.
 * The `systemInstruction` comes from the model adapter (IMAGEN_MASTER_SYSTEM_PROMPT
 * for Imagen 3), so the output is already tuned for the target generation model.
 *
 * The master prompt instructs Gemini to return a structured response with
 * FINAL_PROMPT: and PROMPT_SEGMENTS: sections. This function parses that
 * structured output and returns only the FINAL_PROMPT string, making the
 * return type stable for all callers.
 *
 * Falls back automatically (via withRetry) on rate limits and transient
 * errors. The orchestrator applies the template fallback if this throws.
 *
 * @param sceneInput Optional real-time scene overrides (scene, mood, additionalDetails).
 *   When provided, these take priority over matching profile fields in the prompt.
 *
 * @example
 * ```ts
 * // Inside the orchestrator:
 * const finalPrompt = await compileImagePrompt(
 *   fields,
 *   assembled.raw,
 *   adapter.buildSystemInstruction(),
 *   { timeoutMs: 22_000 },
 * );
 * ```
 */
export async function compileImagePrompt(
  fields: Partial<RenderTemplateFields>,
  assembledPrompt: string,
  systemInstruction: string,
  options: GeminiCallOptions & {
    sceneInput?: { scene?: string; mood?: string; additionalDetails?: string };
  } = {},
): Promise<string> {
  const { sceneInput, ...callOptions } = options;
  const template = getTemplate('prompt-compilation');

  const raw = await generateText(
    systemInstruction, // adapter override (master prompt) takes precedence
    template.buildUserContent({ fields, assembledPrompt, sceneInput }),
    { temperature: 0.75, ...callOptions },
  );

  // The master system prompt returns FINAL_PROMPT: + PROMPT_SEGMENTS: sections.
  // Extract just the final prose prompt; the segments are discarded here but
  // available via parsePromptOutput() for debugging or richer consumers.
  return parsePromptOutput(raw).finalPrompt;
}

// ─── Smart Profile Generation ─────────────────────────────────────────────────

/**
 * Convert a user's natural-language interior description into a complete
 * RenderTemplateFields JSON object using the `smart-profile-gen` Gemini template.
 *
 * The model is instructed to return raw JSON only. This function strips any
 * accidental markdown fencing before parsing, then validates the result has
 * at minimum a non-empty `shopType` field.
 *
 * @throws if Gemini returns invalid JSON or a missing shopType field.
 */
export async function generateSmartProfile(
  intent: string,
  context: { targetModel?: string } = {},
  options: GeminiCallOptions = {},
): Promise<Record<string, string>> {
  const raw = await generateWithTemplate(
    'smart-profile-gen',
    { intent, targetModel: context.targetModel },
    { temperature: 0.4, maxRetries: 2, ...options },
  );

  // Strip accidental markdown fences the model may emit despite instructions
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();

  let parsed: Record<string, string>;
  try {
    parsed = JSON.parse(stripped);
  } catch {
    throw new Error(
      `Smart profile generation returned invalid JSON. Raw response: ${raw.slice(0, 200)}`,
    );
  }

  if (!parsed.shopType || typeof parsed.shopType !== 'string' || !parsed.shopType.trim()) {
    throw new Error(
      'Smart template generation did not return a required "shopType" field.',
    );
  }

  return parsed;
}

// ─── Re-exports ───────────────────────────────────────────────────────────────

export { GeminiError, GeminiConfigError, GeminiTimeoutError, GeminiEmptyResponseError, GeminiApiError } from './client';
export { isRetryableError } from './retry';
export {
  parsePromptOutput,
  parseVisualizationOutput,
  IMAGEN_MASTER_SYSTEM_PROMPT,
  ARCHITECTURAL_VISUALIZATION_SYSTEM_PROMPT,
} from './masterPrompt';
export type {
  ParsedPromptOutput,
  ParsedVisualizationOutput,
  VisualizationPlan,
  VisualizationMaterialEntry,
  VisualizationCameraSpec,
  VisualizationLightingSpec,
} from './masterPrompt';
export type { TemplateId } from './templates';
export type { RetryOptions } from './retry';
