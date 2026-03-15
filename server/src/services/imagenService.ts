/**
 * @deprecated Use `generateImage` from `services/imagen` directly.
 * This module is kept for backward compatibility only. It delegates to the
 * Imagen integration layer (`services/imagen`) which includes typed errors,
 * singleton clients, S3 metadata, and configurable retry.
 */
import { generateImage as imagenGenerateImage } from './imagen';

export interface ImagenResult {
  imageUrl: string;
  imageKey: string;
}

export async function generateImage(
  compiledPrompt: string,
  negativePrompt?: string,
  aspectRatio = '1:1',
): Promise<ImagenResult> {
  const result = await imagenGenerateImage(compiledPrompt, {
    negativePrompt,
    aspectRatio,
  });
  return { imageUrl: result.imageUrl, imageKey: result.imageKey };
}
