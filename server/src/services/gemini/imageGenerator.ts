import { GoogleGenAI } from '@google/genai';
import { uploadImageBuffer, type StorageUploadOptions } from '../imagen/storage';
import { fetchImageAsBase64 } from '../imagen/conditioning';

// ─── Model Constant ───────────────────────────────────────────────────────────

export const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image';

// ─── Custom Error Types ───────────────────────────────────────────────────────

export class GeminiImageError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'GeminiImageError';
  }
}

export class GeminiImageConfigError extends GeminiImageError {
  constructor(message: string) {
    super(message, 'CONFIG_ERROR');
    this.name = 'GeminiImageConfigError';
  }
}

export class GeminiImageTimeoutError extends GeminiImageError {
  constructor(public readonly timeoutMs: number) {
    super(`Gemini image generation timed out after ${timeoutMs}ms`, 'TIMEOUT');
    this.name = 'GeminiImageTimeoutError';
  }
}

export class GeminiImageContentFilterError extends GeminiImageError {
  constructor() {
    super(
      'Gemini rejected the prompt due to content policy. ' +
      'Review your subject, scene, or prompt and try again.',
      'CONTENT_FILTER',
    );
    this.name = 'GeminiImageContentFilterError';
  }
}

// ─── Singleton Client ─────────────────────────────────────────────────────────

let _client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!_client) {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new GeminiImageConfigError(
        'GOOGLE_AI_API_KEY environment variable is not set. ' +
        'Set it in server/.env (local) or AWS Secrets Manager (production).',
      );
    }
    _client = new GoogleGenAI({ apiKey });
  }
  return _client;
}

// ─── Options & Result Types ───────────────────────────────────────────────────

export interface GeminiImageGenerateOptions {
  /**
   * URL of a wireframe/sketch image to condition the generation on.
   * When provided, Gemini will use the spatial layout of the wireframe
   * as a compositional guide for the interior render.
   */
  wireframeUrl?: string | null;
  /** Target aspect ratio string (e.g. '16:9'). Informational — passed as metadata. */
  aspectRatio?: string;
  /**
   * Hard per-attempt timeout in milliseconds.
   * @default 45_000
   */
  timeoutMs?: number;
  /** Metadata attached to the S3 object for traceability. */
  metadata?: Record<string, string>;
}

export interface GeminiImageGenerateResult {
  /** Public URL of the stored image. */
  imageUrl: string;
  /** S3 object key. */
  imageKey: string;
  /** Wall-clock time spent in the Gemini API call only (excludes S3 upload). */
  durationMs: number;
  /** Whether a wireframe was used to condition the generation. */
  conditioned: boolean;
}

// ─── Core Generation Function ─────────────────────────────────────────────────

const DEFAULT_TIMEOUT = 45_000;

/**
 * Generate an interior render image using Gemini 2.5 Flash image generation.
 *
 * When a `wireframeUrl` is provided, the wireframe image is fetched and sent
 * inline alongside the prompt so Gemini uses it as a spatial/compositional
 * reference for the final render.
 *
 * @throws `GeminiImageContentFilterError` — prompt blocked by safety policy
 * @throws `GeminiImageTimeoutError`        — request exceeded `timeoutMs`
 * @throws `GeminiImageConfigError`         — missing API key
 * @throws `GeminiImageError`               — generic API failure
 */
export async function generateImageWithGemini(
  prompt: string,
  options: GeminiImageGenerateOptions = {},
): Promise<GeminiImageGenerateResult> {
  const {
    wireframeUrl,
    aspectRatio,
    timeoutMs = DEFAULT_TIMEOUT,
    metadata = {},
  } = options;

  const client = getClient();

  // ── Optionally fetch wireframe image ────────────────────────────────────────
  let wireframeBase64: string | null = null;
  let wireframeMimeType = 'image/png';
  let conditioned = false;

  if (wireframeUrl) {
    try {
      const fetched = await fetchImageAsBase64(wireframeUrl);
      wireframeBase64 = fetched.base64;
      wireframeMimeType = fetched.mimeType;
      conditioned = true;
      console.info('[gemini/image] Wireframe fetched, conditioning generation');
    } catch (e) {
      console.warn(
        '[gemini/image] Failed to fetch wireframe, falling back to text-only generation:',
        e instanceof Error ? e.message : String(e),
      );
    }
  }

  // ── Build content parts ──────────────────────────────────────────────────────
  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
    { text: prompt },
  ];

  if (wireframeBase64) {
    parts.push({
      inlineData: {
        mimeType: wireframeMimeType,
        data: wireframeBase64,
      },
    });
  }

  // ── Call Gemini image generation ─────────────────────────────────────────────
  const t0 = Date.now();

  const requestPromise = client.models.generateContent({
    model: GEMINI_IMAGE_MODEL,
    contents: [{ parts }],
    config: {
      responseModalities: ['IMAGE'],
    },
  });

  let timeoutHandle: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(
      () => reject(new GeminiImageTimeoutError(timeoutMs)),
      timeoutMs,
    );
  });

  let imageBuffer: Buffer;

  try {
    const response = await Promise.race([requestPromise, timeoutPromise]);
    const durationMs = Date.now() - t0;

    // Extract image bytes from response parts
    const candidates = response.candidates ?? [];
    if (candidates.length === 0) {
      throw new GeminiImageContentFilterError();
    }

    const parts = candidates[0]?.content?.parts ?? [];
    let imageBytes: string | null = null;

    for (const part of parts) {
      if (part.inlineData?.data) {
        imageBytes = part.inlineData.data;
        break;
      }
    }

    if (!imageBytes) {
      // Check finish reason for safety block
      const finishReason = candidates[0]?.finishReason;
      if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
        throw new GeminiImageContentFilterError();
      }
      throw new GeminiImageError(
        'Gemini returned no image data in the response',
        'EMPTY_RESPONSE',
      );
    }

    imageBuffer = Buffer.from(imageBytes, 'base64');

    // ── Upload to S3 ────────────────────────────────────────────────────────────
    const storageOpts: StorageUploadOptions = {
      metadata: {
        'model': GEMINI_IMAGE_MODEL,
        'aspect-ratio': aspectRatio ?? '16:9',
        'conditioned': String(conditioned),
        ...metadata,
      },
    };

    const { imageUrl, imageKey } = await uploadImageBuffer(imageBuffer, storageOpts);

    return { imageUrl, imageKey, durationMs, conditioned };
  } catch (error) {
    if (error instanceof GeminiImageError) throw error;

    const message = error instanceof Error ? error.message : String(error);

    if (/safety|content.?polic|blocked|inappropriate/i.test(message)) {
      throw new GeminiImageContentFilterError();
    }

    throw new GeminiImageError(message, 'API_ERROR');
  } finally {
    clearTimeout(timeoutHandle!);
  }
}

// ─── Internal Reset (test helper) ────────────────────────────────────────────

/** @internal Only call in tests to reset the singleton between suites. */
export function _resetGeminiImageClient(): void {
  _client = null;
}
