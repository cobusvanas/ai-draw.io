import { GeminiError, GeminiTimeoutError, GeminiEmptyResponseError, GeminiApiError } from './client';

// ─── Retry Options ────────────────────────────────────────────────────────────

export interface RetryOptions {
  /**
   * Total number of attempts (first attempt + N retries).
   * @default 3
   */
  maxAttempts: number;
  /**
   * Delay before the second attempt, in milliseconds.
   * Subsequent delays are doubled (exponential backoff).
   * @default 600
   */
  baseDelayMs: number;
  /**
   * Upper bound on computed delay to prevent unbounded waits.
   * @default 8_000
   */
  maxDelayMs: number;
}

const DEFAULT_RETRY: RetryOptions = {
  maxAttempts: 3,
  baseDelayMs: 600,
  maxDelayMs:  8_000,
};

// ─── Retryable Error Detection ────────────────────────────────────────────────

/**
 * HTTP status codes that indicate a transient failure worth retrying.
 * 429 = rate limit, 500/503 = transient server errors.
 */
const RETRYABLE_STATUSES = new Set([429, 500, 503]);

/**
 * Message patterns that identify retryable failures when no status code is
 * directly available (e.g. gRPC-style errors from the Gemini SDK).
 */
const RETRYABLE_PATTERNS: RegExp[] = [
  /rate.?limit/i,
  /quota.?exceed/i,
  /resource.?exhausted/i,      // gRPC RESOURCE_EXHAUSTED
  /service.?unavailable/i,     // gRPC UNAVAILABLE
  /too.?many.?requests/i,
  /\bUNAVAILABLE\b/,
  /\bRESOURCE_EXHAUSTED\b/,
  /\bINTERNAL\b/,              // gRPC INTERNAL (transient)
  /connection.?reset/i,
  /econnreset/i,
  /socket.?hang.?up/i,
];

/**
 * Returns true if the error is considered transient and the request should
 * be retried. Returns false for permanent failures (config errors, bad input).
 */
export function isRetryableError(error: Error): boolean {
  // Timeouts and empty responses are always retryable
  if (error instanceof GeminiTimeoutError) return true;
  if (error instanceof GeminiEmptyResponseError) return true;

  // API errors: check HTTP status first, then fall through to message patterns
  if (error instanceof GeminiApiError) {
    if (error.status !== undefined) return RETRYABLE_STATUSES.has(error.status);
  }

  // Config errors (missing API key) are never retryable
  if (error.name === 'GeminiConfigError') return false;

  // Fall back to pattern matching on the error message
  return RETRYABLE_PATTERNS.some((p) => p.test(error.message));
}

// ─── Retry Wrapper ────────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Wraps an async function with exponential-backoff retry logic.
 *
 * - Non-retryable errors are rethrown immediately.
 * - Retryable errors trigger a wait + retry up to `maxAttempts` total.
 * - Delay formula: `min(baseDelayMs × 2^(attempt−1), maxDelayMs) ± 20% jitter`
 *
 * @param fn       The async function to run. Receives the current attempt number (1-based).
 * @param options  Retry configuration overrides.
 *
 * @example
 * ```ts
 * const text = await withRetry(
 *   (attempt) => {
 *     console.log(`Attempt ${attempt}`);
 *     return callGemini(content, options);
 *   },
 *   { maxAttempts: 3, baseDelayMs: 500 },
 * );
 * ```
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: Partial<RetryOptions> = {},
): Promise<T> {
  const { maxAttempts, baseDelayMs, maxDelayMs } = { ...DEFAULT_RETRY, ...options };
  let lastError!: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Non-retryable or final attempt — propagate immediately
      if (!isRetryableError(lastError) || attempt === maxAttempts) {
        throw lastError;
      }

      // Exponential backoff: 600ms → 1.2s → 2.4s … capped at maxDelayMs
      const exponential = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxDelayMs);
      // ±20% jitter to spread concurrent retries
      const jitter      = exponential * 0.2 * (Math.random() * 2 - 1);
      const delay       = Math.max(0, Math.round(exponential + jitter));

      console.warn(
        `[gemini/retry] Attempt ${attempt}/${maxAttempts} failed` +
        ` (${lastError.name}: ${lastError.message}).` +
        ` Retrying in ${delay}ms…`,
      );

      await sleep(delay);
    }
  }

  // TypeScript narrowing: loop always throws before reaching here
  throw lastError;
}

// ─── Re-export error classes for consumers ───────────────────────────────────
export { GeminiError, GeminiTimeoutError, GeminiEmptyResponseError, GeminiApiError };
