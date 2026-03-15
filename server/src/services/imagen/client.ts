import { GoogleGenAI } from '@google/genai';
import {
  buildReferenceImages,
  CONDITIONING_EDIT_MODE,
  CONDITIONING_MODEL,
  type ConditioningImage,
} from './conditioning';

// ─── Custom Error Types ───────────────────────────────────────────────────────

export class ImagenError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'ImagenError';
  }
}

/** API key missing — non-retryable. */
export class ImagenConfigError extends ImagenError {
  constructor(message: string) {
    super(message, 'CONFIG_ERROR');
    this.name = 'ImagenConfigError';
  }
}

/** Request exceeded the per-attempt timeout — retryable. */
export class ImagenTimeoutError extends ImagenError {
  constructor(public readonly timeoutMs: number) {
    super(`Imagen request timed out after ${timeoutMs}ms`, 'TIMEOUT');
    this.name = 'ImagenTimeoutError';
  }
}

/**
 * The API returned a 4xx/5xx status.
 * Retryable for 429/500/503; permanent for 400/401/403.
 */
export class ImagenApiError extends ImagenError {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message, `API_ERROR_${status ?? 'UNKNOWN'}`);
    this.name = 'ImagenApiError';
  }
}

/**
 * Imagen rejected the prompt due to content / safety policy.
 * NOT retryable — the caller must modify the prompt.
 */
export class ImagenContentFilterError extends ImagenError {
  constructor() {
    super(
      'Imagen rejected the prompt due to content policy. ' +
      'Review your subject, scene, or negative prompt and try again.',
      'CONTENT_FILTER',
    );
    this.name = 'ImagenContentFilterError';
  }
}

// ─── Aspect Ratio Registry ────────────────────────────────────────────────────

/**
 * All aspect ratios accepted by the Imagen API.
 * Values map the canonical string → the string to pass to the API.
 * Ratios not in this map fall back to '1:1'.
 */
export const SUPPORTED_ASPECT_RATIOS = new Map<string, string>([
  ['1:1',  '1:1'],
  ['16:9', '16:9'],
  ['9:16', '9:16'],
  ['4:3',  '4:3'],
  ['3:4',  '3:4'],
  ['3:2',  '3:2'],
  ['2:3',  '2:3'],
  ['4:5',  '4:5'],
]);

export const DEFAULT_ASPECT_RATIO = '1:1';
export const DEFAULT_MODEL        = 'imagen-4.0-fast-generate-001';

function normalizeAspectRatio(ratio?: string): string {
  if (!ratio) return DEFAULT_ASPECT_RATIO;
  return SUPPORTED_ASPECT_RATIOS.get(ratio) ?? DEFAULT_ASPECT_RATIO;
}

// ─── Content Filter Detection ─────────────────────────────────────────────────

const CONTENT_FILTER_PATTERNS: RegExp[] = [
  /safety/i,
  /content.?polic/i,
  /policy.?violat/i,
  /blocked/i,
  /inappropriate/i,
  /restricted/i,
];

function isContentFilterError(message: string, status?: number): boolean {
  if (status === 400) return CONTENT_FILTER_PATTERNS.some((p) => p.test(message));
  return CONTENT_FILTER_PATTERNS.some((p) => p.test(message));
}

// ─── Singleton Client ─────────────────────────────────────────────────────────

/**
 * Single GoogleGenAI instance reused across all warm Lambda invocations.
 * Imagen and Gemini each hold their own singleton to keep concerns separate.
 */
let _client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!_client) {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new ImagenConfigError(
        'GOOGLE_AI_API_KEY environment variable is not set. ' +
        'Set it in server/.env (local) or AWS Secrets Manager (production).',
      );
    }
    _client = new GoogleGenAI({ apiKey });
  }
  return _client;
}

// ─── Raw Call Options ─────────────────────────────────────────────────────────

export interface ImagenRawOptions {
  /** Which Imagen model to invoke. @default 'imagen-4.0-fast-generate-001' */
  model?: string;
  /** Target aspect ratio. Unknown values fall back to '1:1'. */
  aspectRatio?: string;
  /** Comma-separated list of features to exclude from the image. */
  negativePrompt?: string;
  /** How many images to generate per call. @default 1 */
  numberOfImages?: number;
  /**
   * Hard per-attempt timeout in milliseconds.
   * Imagen generation typically takes 15–35s.
   * Set below the Lambda's remaining budget.
   * @default 35_000
   */
  timeoutMs?: number;
  /**
   * Reproducibility seed (0 – 2,147,483,647).
   * When provided, the same prompt + seed combination produces consistent output.
   * Not compatible with watermark generation.
   */
  seed?: number;
  /**
   * Layout conditioning images (wireframe, floorplan, depth map).
   * When provided the request switches from `generateImages` to `editImage`
   * using `ControlReferenceImage` objects, which requires a capability model.
   * The model is automatically overridden to `imagen-3.0-capability-001`
   * unless `model` is explicitly set.
   */
  conditioningImages?: ConditioningImage[];
}

// Re-export so callers don't need to import from conditioning directly
export type { ConditioningImage };

// ─── Low-Level API Call ───────────────────────────────────────────────────────

const DEFAULT_TIMEOUT = 35_000;

/**
 * Low-level Imagen API call. Returns raw image data as `Buffer[]`
 * (one buffer per generated image).
 *
 * Does NOT include retry logic — retry is handled by `generateImage()` in index.ts.
 *
 * Throws typed errors:
 * - `ImagenContentFilterError` — prompt rejected; do NOT retry
 * - `ImagenTimeoutError`       — request too slow; may retry
 * - `ImagenApiError`           — HTTP 4xx/5xx; retry only for 429/500/503
 * - `ImagenConfigError`        — missing API key; do NOT retry
 *
 * @example
 * ```ts
 * const [buffer] = await callImagen('a lone samurai at golden hour', {
 *   aspectRatio: '16:9',
 *   negativePrompt: 'blurry, watermark',
 *   timeoutMs: 30_000,
 * });
 * ```
 */
export async function callImagen(
  prompt: string,
  options: ImagenRawOptions = {},
): Promise<Buffer[]> {
  const {
    model,
    aspectRatio,
    numberOfImages = 1,
    timeoutMs      = DEFAULT_TIMEOUT,
    seed,
    conditioningImages,
  } = options;

  const hasConditioning = conditioningImages && conditioningImages.length > 0;

  const client = getClient();

  // ── Choose API path based on presence of conditioning images ────────────────
  // text-to-image → generateImages (fast model)
  // image conditioning  → editImage (capability model)
  const requestPromise = hasConditioning
    ? _callImagenEdit(client, prompt, {
        model:             model ?? CONDITIONING_MODEL,
        aspectRatio,
        numberOfImages,
        seed,
        conditioningImages,
      })
    : client.models.generateImages({
        model:  model ?? DEFAULT_MODEL,
        prompt,
        config: {
          numberOfImages,
          aspectRatio: normalizeAspectRatio(aspectRatio),
          ...(seed != null ? { seed } : {}),
        },
      });

  // Race the API call against a hard timeout
  let timeoutHandle: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(
      () => reject(new ImagenTimeoutError(timeoutMs)),
      timeoutMs,
    );
  });

  try {
    const response = await Promise.race([requestPromise, timeoutPromise]);
    const images = response.generatedImages ?? [];

    if (images.length === 0) {
      throw new ImagenContentFilterError();
    }

    const buffers: Buffer[] = [];
    for (const img of images) {
      const bytes = img.image?.imageBytes;
      if (bytes) {
        buffers.push(Buffer.from(bytes as string, 'base64'));
      }
      // Images with no bytes were individually filtered — skip silently
    }

    if (buffers.length === 0) {
      throw new ImagenContentFilterError();
    }

    return buffers;
  } catch (error) {
    if (error instanceof ImagenError) throw error;

    const message = error instanceof Error ? error.message : String(error);
    const statusMatch = message.match(/\[(\d{3})/);
    const status = statusMatch ? parseInt(statusMatch[1], 10) : undefined;

    if (isContentFilterError(message, status)) {
      throw new ImagenContentFilterError();
    }

    throw new ImagenApiError(message, status);
  } finally {
    clearTimeout(timeoutHandle!);
  }
}

// ─── Internal: editImage path ─────────────────────────────────────────────────

interface EditCallOptions {
  model: string;
  aspectRatio?: string;
  numberOfImages: number;
  seed?: number;
  conditioningImages: ConditioningImage[];
}

async function _callImagenEdit(
  client: GoogleGenAI,
  prompt: string,
  opts: EditCallOptions,
) {
  const referenceImages = buildReferenceImages(opts.conditioningImages);

  console.info(
    `[imagen/edit] Conditioning render with ${referenceImages.length} reference image(s)` +
    ` using model ${opts.model}`,
  );

  return client.models.editImage({
    model:  opts.model,
    prompt,
    referenceImages,
    config: {
      numberOfImages: opts.numberOfImages,
      aspectRatio:    normalizeAspectRatio(opts.aspectRatio),
      editMode:       CONDITIONING_EDIT_MODE,
      ...(opts.seed != null ? { seed: opts.seed } : {}),
    },
  });
}

// ─── Internal Reset (test helper) ────────────────────────────────────────────

/** @internal Only call in tests to reset the singleton between suites. */
export function _resetClient(): void {
  _client = null;
}
