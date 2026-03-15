/**
 * @deprecated Use `orchestratePrompt()` from `services/promptOrchestrator` instead.
 * This module is kept for backward compatibility only. It delegates to the
 * Gemini integration layer (`services/gemini`) with retry and timeout handling.
 */
import type { ProfileFields } from '../types/profiles';
import { generateWithTemplate } from './gemini';

export async function compilePrompt(fields: ProfileFields): Promise<string> {
  return generateWithTemplate(
    'prompt-compilation',
    {
      fields,
      assembledPrompt: `Compile this profile into an image generation prompt:\n${JSON.stringify(fields, null, 2)}`,
    },
  );
}
