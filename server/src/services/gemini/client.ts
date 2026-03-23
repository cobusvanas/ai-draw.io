import { GoogleGenAI } from '@google/genai';

// ─── Custom Error Types ───────────────────────────────────────────────────────

export class GeminiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'GeminiError';
  }
}

/** API key missing or malformed — non-retryable. */
export class GeminiConfigError extends GeminiError {
  constructor(message: string) {
    super(message, 'CONFIG_ERROR');
    this.name = 'GeminiConfigError';
  }
}

/** Request exceeded the configured timeout — retryable. */
export class GeminiTimeoutError extends GeminiError {
  constructor(public readonly timeoutMs: number) {
    super(`Gemini request timed out after ${timeoutMs}ms`, 'TIMEOUT');
    this.name = 'GeminiTimeoutError';
  }
}

/** Model returned an empty response body — retryable. */
export class GeminiEmptyResponseError extends GeminiError {
  constructor() {
    super('Gemini returned an empty response', 'EMPTY_RESPONSE');
    this.name = 'GeminiEmptyResponseError';
  }
}

/** API returned a 4xx/5xx status — retryable only for 429/5xx. */
export class GeminiApiError extends GeminiError {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message, `API_ERROR_${status ?? 'UNKNOWN'}`);
    this.name = 'GeminiApiError';
  }
}

// ─── Singleton Client ─────────────────────────────────────────────────────────

/**
 * Single GoogleGenAI instance reused across all warm Lambda invocations.
 * Avoids the overhead of re-instantiating the client on every request.
 */
let _client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!_client) {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new GeminiConfigError(
        'GOOGLE_AI_API_KEY environment variable is not set. ' +
        'Set it in server/.env (local) or AWS Secrets Manager (production).',
      );
    }
    _client = new GoogleGenAI({ apiKey });
  }
  return _client;
}

// ─── Call Options ─────────────────────────────────────────────────────────────

export interface GeminiRawCallOptions {
  /** Gemini model to use. @default 'gemini-2.5-flash' */
  model?: string;
  /**
   * Request timeout in milliseconds.
   * If the request takes longer, a GeminiTimeoutError is thrown (retryable).
   * @default 25_000
   */
  timeoutMs?: number;
  /** System instruction injected as a separate turn before the user message. */
  systemInstruction?: string;
  /**
   * Sampling temperature.
   * - ~0.7 for creative tasks (prompt compilation, scene expansion)
   * - ~0.3 for structured tasks (critique, classification)
   * @default 0.7
   */
  temperature?: number;
}

// ─── Core Call Function ───────────────────────────────────────────────────────

const DEFAULT_MODEL   = 'gemini-2.5-flash';
const DEFAULT_TIMEOUT = 25_000;
const DEFAULT_TEMP    = 0.7;

/**
 * Low-level function that executes a single Gemini API call with:
 * - Singleton client reuse
 * - Hard timeout via Promise.race
 * - Typed error classification
 *
 * Does NOT include retry logic — wrap with `withRetry()` from retry.ts.
 *
 * @example
 * ```ts
 * const text = await callGemini('Describe a sunset', {
 *   systemInstruction: 'You are a poet.',
 *   temperature: 0.9,
 *   timeoutMs: 20_000,
 * });
 * ```
 */
export async function callGemini(
  userContent: string,
  options: GeminiRawCallOptions = {},
): Promise<string> {
  const {
    model       = DEFAULT_MODEL,
    timeoutMs   = DEFAULT_TIMEOUT,
    systemInstruction,
    temperature = DEFAULT_TEMP,
  } = options;

  const client = getClient();

  // Build request — keeping only defined config keys to avoid SDK warnings
  const requestPromise = client.models.generateContent({
    model,
    contents: userContent,
    config: {
      ...(systemInstruction !== undefined ? { systemInstruction } : {}),
      temperature,
    },
  });

  // Race request against a hard timeout.
  // GeminiTimeoutError is classified as retryable in retry.ts.
  let timeoutHandle: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(
      () => reject(new GeminiTimeoutError(timeoutMs)),
      timeoutMs,
    );
  });

  try {
    const response = await Promise.race([requestPromise, timeoutPromise]);
    const text = response.text?.trim();
    if (!text) throw new GeminiEmptyResponseError();
    return text;
  } catch (error) {
    // Re-classify generic API errors into typed GeminiApiErrors
    if (error instanceof GeminiError) throw error;

    const message = error instanceof Error ? error.message : String(error);

    // Extract HTTP status from SDK error messages (e.g. "[429 Too Many Requests]")
    const statusMatch = message.match(/\[(\d{3})/);
    const status = statusMatch ? parseInt(statusMatch[1], 10) : undefined;

    throw new GeminiApiError(message, status);
  } finally {
    clearTimeout(timeoutHandle!);
  }
}

// ─── Multimodal Call (image + text) ───────────────────────────────────────────

export interface GeminiImageCallOptions extends GeminiRawCallOptions {
  /** MIME type of the image. @default 'image/jpeg' */
  imageMimeType?: string;
}

/**
 * Low-level multimodal Gemini call that accepts a base64-encoded image alongside
 * text. Used by the layout analyzer to send wireframe/floorplan images for
 * spatial analysis.
 *
 * Shares the same timeout and error classification logic as `callGemini`.
 *
 * @param base64Image Base64-encoded image data (no data-URL prefix).
 * @param userText    Text prompt accompanying the image.
 * @param options     Same options as `callGemini` plus optional imageMimeType.
 *
 * @example
 * ```ts
 * const analysis = await callGeminiWithImage(base64Data, 'Describe the layout', {
 *   systemInstruction: LAYOUT_ANALYSIS_SYSTEM_PROMPT,
 *   temperature: 0.2,
 *   timeoutMs: 20_000,
 * });
 * ```
 */
export async function callGeminiWithImage(
  base64Image: string,
  userText: string,
  options: GeminiImageCallOptions = {},
): Promise<string> {
  const {
    model         = DEFAULT_MODEL,
    timeoutMs     = DEFAULT_TIMEOUT,
    systemInstruction,
    temperature   = DEFAULT_TEMP,
    imageMimeType = 'image/jpeg',
  } = options;

  const client = getClient();

  const requestPromise = client.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: userText },
          { inlineData: { mimeType: imageMimeType, data: base64Image } },
        ],
      },
    ],
    config: {
      ...(systemInstruction !== undefined ? { systemInstruction } : {}),
      temperature,
    },
  });

  let timeoutHandle: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(
      () => reject(new GeminiTimeoutError(timeoutMs)),
      timeoutMs,
    );
  });

  try {
    const response = await Promise.race([requestPromise, timeoutPromise]);
    const text = response.text?.trim();
    if (!text) throw new GeminiEmptyResponseError();
    return text;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    const statusMatch = message.match(/\[(\d{3})/);
    const status = statusMatch ? parseInt(statusMatch[1], 10) : undefined;
    throw new GeminiApiError(message, status);
  } finally {
    clearTimeout(timeoutHandle!);
  }
}

// ─── Multimodal Call (multiple images + text) ────────────────────────────────

export interface GeminiMultiImageCallOptions extends GeminiRawCallOptions {
  /** MIME type to apply to all images. @default 'image/jpeg' */
  imageMimeType?: string;
}

/**
 * Low-level multimodal Gemini call that accepts multiple base64-encoded images
 * alongside a text prompt. Used for mood board analysis where several reference
 * images are sent in a single request.
 *
 * @param base64Images Array of base64-encoded image data strings (no data-URL prefix).
 * @param userText     Text prompt accompanying the images.
 * @param options      Same options as `callGemini` plus optional imageMimeType.
 */
export async function callGeminiWithImages(
  base64Images: string[],
  userText: string,
  options: GeminiMultiImageCallOptions = {},
): Promise<string> {
  const {
    model         = DEFAULT_MODEL,
    timeoutMs     = DEFAULT_TIMEOUT,
    systemInstruction,
    temperature   = DEFAULT_TEMP,
    imageMimeType = 'image/jpeg',
  } = options;

  const client = getClient();

  const imageParts = base64Images.map((data) => ({
    inlineData: { mimeType: imageMimeType, data },
  }));

  const requestPromise = client.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: userText },
          ...imageParts,
        ],
      },
    ],
    config: {
      ...(systemInstruction !== undefined ? { systemInstruction } : {}),
      temperature,
    },
  });

  let timeoutHandle: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(
      () => reject(new GeminiTimeoutError(timeoutMs)),
      timeoutMs,
    );
  });

  try {
    const response = await Promise.race([requestPromise, timeoutPromise]);
    const text = response.text?.trim();
    if (!text) throw new GeminiEmptyResponseError();
    return text;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    const statusMatch = message.match(/\[(\d{3})/);
    const status = statusMatch ? parseInt(statusMatch[1], 10) : undefined;
    throw new GeminiApiError(message, status);
  } finally {
    clearTimeout(timeoutHandle!);
  }
}

// ─── Internal Reset (test helper) ────────────────────────────────────────────

/** @internal Only call in tests to reset the singleton between suites. */
export function _resetClient(): void {
  _client = null;
}
