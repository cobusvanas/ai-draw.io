import {
  callImagen,
  ImagenContentFilterError,
  ImagenTimeoutError,
  ImagenApiError,
  type ImagenRawOptions,
  type ConditioningImage,
} from './client';
import { uploadImageBuffer, type StorageUploadOptions } from './storage';

// ─── Public Options & Result Types ────────────────────────────────────────────

export interface ImagenGenerateOptions {
  /** Comma-separated list of features to exclude from the image. */
  negativePrompt?: string;
  /**
   * Target aspect ratio (e.g. '16:9', '1:1', '9:16').
   * Unknown values fall back to '1:1'.
   */
  aspectRatio?: string;
  /** Override the default Imagen model. */
  model?: string;
  /**
   * Per-attempt timeout in milliseconds.
   * Imagen generation typically takes 15–35s; set below the Lambda's remaining budget.
   *
   * Budget example for a 60s Lambda:
   *   - Gemini compile: ~22s max
   *   - DB operations:  ~1s
   *   - Available:      ~37s → use 33_000ms to leave 4s of headroom
   *
   * @default 33_000
   */
  timeoutMs?: number;
  /**
   * Total number of generation attempts.
   * Content filter errors are NEVER retried — they throw immediately.
   * Transient failures (timeout, 429, 500) ARE retried up to this limit.
   *
   * Keep low for synchronous Lambdas: each retry adds ~15–35s to latency.
   * @default 1  (no retry)
   */
  maxAttempts?: number;
  /**
   * Metadata attached to the S3 object for traceability and auditability.
   * Common keys: 'profile-id', 'job-id', 'model', 'aspect-ratio', 'render-plan-version'.
   */
  metadata?: Record<string, string>;
  /**
   * Reproducibility seed (0 – 2,147,483,647).
   * When set, the same prompt + seed should produce consistent output.
   * Not available when watermark generation is enabled.
   */
  seed?: number;
  /**
   * Layout conditioning images (wireframe, floorplan, depth map) to guide
   * the spatial composition of the render. When provided, the request
   * switches from text-to-image to image-conditioned generation using
   * Imagen's ControlReferenceImage API (requires a capability model).
   */
  conditioningImages?: ConditioningImage[];
}

export interface ImagenGenerateResult {
  /** Public URL of the stored image. */
  imageUrl: string;
  /** S3 object key (for deletion, lifecycle management). */
  imageKey: string;
  /** Wall-clock time spent in the Imagen API call only (excludes S3 upload). */
  imagenDurationMs: number;
}

// ─── Retry Logic ──────────────────────────────────────────────────────────────

// HTTP status codes that indicate a transient failure worth retrying
const RETRYABLE_STATUSES = new Set([429, 500, 503]);

function isRetryable(error: unknown): boolean {
  if (error instanceof ImagenContentFilterError) return false; // never retry content filters
  if (error instanceof ImagenTimeoutError) return true;
  if (error instanceof ImagenApiError) {
    return error.status !== undefined
      ? RETRYABLE_STATUSES.has(error.status)
      : true; // unknown status → optimistic retry
  }
  return false;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ─── Main Generation Pipeline ─────────────────────────────────────────────────

/**
 * Full Imagen 3 generation pipeline:
 *
 *   1. Call the Imagen API with a hard per-attempt timeout
 *   2. Optionally retry on transient failures (configurable)
 *   3. Decode the base64 image bytes into a Buffer
 *   4. Upload the PNG buffer to S3 with traceability metadata
 *   5. Return the public URL, S3 key, and Imagen call duration
 *
 * Error contract:
 * - `ImagenContentFilterError` — prompt rejected by safety policy; NOT retried;
 *   caller should surface this as a user-facing 422 error.
 * - `ImagenTimeoutError`       — per-attempt timeout exceeded; retried if `maxAttempts > 1`.
 * - `ImagenApiError`           — HTTP 4xx/5xx from the API; retried for 429/500/503.
 * - `ImagenConfigError`        — missing `GOOGLE_AI_API_KEY`; throws immediately.
 * - `Error`                    — S3 upload failure; not retried (S3 is generally reliable).
 *
 * @example
 * ```ts
 * // Standard usage from generate.ts Lambda (budget: ~33s for Imagen):
 * const { imageUrl, imageKey, imagenDurationMs } = await generateImage(
 *   'A lone samurai in golden-hour light, cinematic photography...',
 *   {
 *     aspectRatio:   '16:9',
 *     negativePrompt: 'blurry, watermark, distorted',
 *     timeoutMs:     33_000,
 *     metadata: { 'profile-id': profileId, 'job-id': jobId },
 *   },
 * );
 *
 * // With one retry (use only if Lambda timeout budget allows):
 * const result = await generateImage(prompt, { maxAttempts: 2, timeoutMs: 25_000 });
 * ```
 */
export async function generateImage(
  prompt: string,
  options: ImagenGenerateOptions = {},
): Promise<ImagenGenerateResult> {
  const {
    negativePrompt,
    aspectRatio,
    model,
    timeoutMs,
    maxAttempts = 1,
    metadata = {},
    seed,
    conditioningImages,
  } = options;

  const rawOpts: ImagenRawOptions = {
    negativePrompt,
    aspectRatio,
    model,
    timeoutMs,
    seed,
    conditioningImages,
  };

  const storageOpts: StorageUploadOptions = {
    metadata: {
      'aspect-ratio': aspectRatio ?? '1:1',
      'model': model ?? 'imagen-4.0-fast-generate-001',
      ...metadata,
    },
  };

  const totalAttempts = Math.max(1, maxAttempts);
  let lastError!: Error;

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    const t0 = Date.now();
    try {
      const [imageBuffer] = await callImagen(prompt, rawOpts);
      const imagenDurationMs = Date.now() - t0;

      // Upload immediately after a successful generation
      const { imageUrl, imageKey } = await uploadImageBuffer(imageBuffer, storageOpts);

      return { imageUrl, imageKey, imagenDurationMs };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Content filter errors propagate immediately — no retry
      if (!isRetryable(lastError) || attempt >= totalAttempts) {
        throw lastError;
      }

      // Linear backoff: 1.5s × attempt (keeps retries within the Lambda budget)
      const delay = 1_500 * attempt;
      console.warn(
        `[imagen/retry] Attempt ${attempt}/${totalAttempts} failed` +
        ` (${lastError.name}: ${lastError.message}). Retrying in ${delay}ms…`,
      );
      await sleep(delay);
    }
  }

  throw lastError;
}

// ─── Re-exports ───────────────────────────────────────────────────────────────

export {
  ImagenError,
  ImagenConfigError,
  ImagenTimeoutError,
  ImagenApiError,
  ImagenContentFilterError,
  SUPPORTED_ASPECT_RATIOS,
  DEFAULT_MODEL as IMAGEN_DEFAULT_MODEL,
} from './client';

export { buildImageUrl, buildImageKey } from './storage';

export {
  buildConditioningImages,
  fetchImageAsBase64,
  CONDITIONING_MODEL,
  type ConditioningImage,
  type ConditioningRole,
  type ConditioningUrls,
} from './conditioning';
