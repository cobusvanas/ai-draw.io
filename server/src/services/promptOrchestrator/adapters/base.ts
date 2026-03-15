// ─── Model Adapter Interface ──────────────────────────────────────────────────

/**
 * Static capability descriptor for a model adapter.
 * Consumed by the orchestrator to make formatting decisions.
 */
export interface ModelAdapterConfig {
  /** Soft cap on prompt length in characters. */
  maxPromptChars: number;
  /** Whether the model accepts a separate negative prompt parameter. */
  supportsNegativePrompt: boolean;
  /**
   * Prompt style the model responds best to:
   * - 'natural'  → flowing prose sentences
   * - 'tags'     → comma-separated keyword list
   * - 'hybrid'   → descriptive phrases with comma separators
   */
  preferredPromptStyle: 'natural' | 'tags' | 'hybrid';
}

/**
 * A ModelAdapter handles all model-specific prompt formatting concerns:
 *  - Cleaning / normalising the raw prompt text
 *  - Injecting model-specific quality signals
 *  - Providing the system instruction that guides Gemini's rewrite
 *  - Formatting the negative prompt (if supported)
 */
export interface ModelAdapter {
  /** Human-readable model name (e.g. "imagen-3"). */
  readonly name: string;
  /** Static configuration for the orchestrator to inspect. */
  readonly config: ModelAdapterConfig;

  /**
   * Post-process the AI-enhanced (or template-assembled) prompt into the
   * exact format the target model expects.
   */
  formatPrompt(prompt: string): string;

  /**
   * Format the negative prompt for submission to the model.
   * Returns `undefined` if the model does not support negative prompts
   * or if the input is empty.
   */
  formatNegativePrompt(negativePrompt?: string): string | undefined;

  /**
   * Build the system instruction passed to Gemini when enhancing the prompt.
   * Each adapter crafts instructions that guide Gemini to produce output
   * optimised for its specific model.
   */
  buildSystemInstruction(): string;
}
