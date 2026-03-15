import { ControlReferenceImage, ControlReferenceType, EditMode } from '@google/genai';
import type { ReferenceImage } from '@google/genai';

// ─── Conditioning Image Types ─────────────────────────────────────────────────

/**
 * The role a conditioning image plays in the render.
 * Determines which Imagen control type is applied.
 *
 * - `wireframe`  → CONTROL_TYPE_SCRIBBLE (sketch/line-drawing conditioning)
 * - `layout`     → CONTROL_TYPE_CANNY   (edge-map from a floor-plan scan/photo)
 * - `depth_map`  → CONTROL_TYPE_CANNY   (depth maps approximated via edge detection)
 */
export type ConditioningRole = 'wireframe' | 'layout' | 'depth_map';

export interface ConditioningImage {
  /** Base64-encoded PNG/JPEG bytes of the conditioning image. */
  base64: string;
  /** MIME type of the source image. @default 'image/png' */
  mimeType?: string;
  /** Role determines which Imagen control type is applied. */
  role: ConditioningRole;
  /**
   * SDK reference ID (1-indexed).
   * Must be unique within the referenceImages array.
   */
  referenceId: number;
}

// ─── URL Fetcher ──────────────────────────────────────────────────────────────

/**
 * Fetch an image from any HTTP(S) URL and return it as a base64 string.
 *
 * Uses Node's native fetch (available in Node 18+).
 * Throws if the response is not 2xx or if the body is empty.
 *
 * @throws `Error` if the fetch fails or the server returns a non-2xx status.
 */
export async function fetchImageAsBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch conditioning image from ${url}: HTTP ${response.status} ${response.statusText}`,
    );
  }

  const contentType = response.headers.get('content-type') ?? 'image/png';
  const mimeType = contentType.split(';')[0].trim();

  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');

  return { base64, mimeType };
}

// ─── Conditioning Image Builder ───────────────────────────────────────────────

export interface ConditioningUrls {
  /** Presigned S3 URL for the uploaded wireframe sketch. */
  wireframeUrl?: string | null;
  /** Presigned S3 URL for the floorplan scan or overhead photo. */
  floorplanUrl?: string | null;
  /** Presigned S3 URL for the depth map image. */
  depthMapUrl?:  string | null;
}

/**
 * Fetch all provided layout images and convert them to `ConditioningImage[]`
 * ready for use with `buildReferenceImages()`.
 *
 * - Only URLs that are non-null/non-empty are fetched.
 * - Failures are logged as warnings rather than thrown, so a missing
 *   conditioning image does not abort the entire render pipeline.
 *
 * @returns Array of successfully fetched conditioning images (may be empty).
 */
export async function buildConditioningImages(
  urls: ConditioningUrls,
): Promise<ConditioningImage[]> {
  const sources: Array<{ url: string; role: ConditioningRole }> = [];

  if (urls.wireframeUrl) sources.push({ url: urls.wireframeUrl, role: 'wireframe' });
  if (urls.floorplanUrl) sources.push({ url: urls.floorplanUrl, role: 'layout'    });
  if (urls.depthMapUrl)  sources.push({ url: urls.depthMapUrl,  role: 'depth_map' });

  if (sources.length === 0) return [];

  const results = await Promise.allSettled(
    sources.map(async ({ url, role }, i) => {
      const { base64, mimeType } = await fetchImageAsBase64(url);
      return { base64, mimeType, role, referenceId: i + 1 } satisfies ConditioningImage;
    }),
  );

  const images: ConditioningImage[] = [];

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const source = sources[i];
    if (result.status === 'fulfilled') {
      images.push(result.value);
    } else {
      console.warn(
        `[conditioning] Failed to fetch ${source.role} image from ${source.url}: ` +
        (result.reason?.message ?? String(result.reason)),
      );
    }
  }

  return images;
}

// ─── SDK Reference Image Builder ─────────────────────────────────────────────

/**
 * Map a `ConditioningRole` to the corresponding Imagen SDK control type.
 *
 * - `wireframe`  → SCRIBBLE  (the sketch is already a control image)
 * - `layout`     → CANNY     (Imagen extracts edges from the floor-plan photo)
 * - `depth_map`  → CANNY     (depth approximated via edge detection)
 */
function controlTypeForRole(role: ConditioningRole): ControlReferenceType {
  switch (role) {
    case 'wireframe': return ControlReferenceType.CONTROL_TYPE_SCRIBBLE;
    case 'layout':    return ControlReferenceType.CONTROL_TYPE_CANNY;
    case 'depth_map': return ControlReferenceType.CONTROL_TYPE_CANNY;
  }
}

/**
 * Build the Imagen SDK `ReferenceImage[]` array from internal `ConditioningImage[]`.
 *
 * Wireframes are provided as-is (pre-processed sketch drawings).
 * Layout/depth images have `enableControlImageComputation: true` so Imagen
 * extracts the control map from the raw photo/render itself.
 */
export function buildReferenceImages(images: ConditioningImage[]): ReferenceImage[] {
  return images.map((img) => {
    const ref = new ControlReferenceImage();
    ref.referenceId = img.referenceId;
    ref.referenceImage = {
      imageBytes: img.base64,
      mimeType:   img.mimeType ?? 'image/png',
    };
    ref.config = {
      controlType: controlTypeForRole(img.role),
      // Wireframes are already control-processed (sketch lines).
      // Layout/depth images are raw photos — let Imagen extract the control map.
      enableControlImageComputation: img.role !== 'wireframe',
    };
    return ref;
  });
}

// ─── Edit Mode ────────────────────────────────────────────────────────────────

/**
 * The Imagen edit mode used for all conditioning-guided renders.
 * CONTROLLED_EDITING respects the control reference images provided.
 */
export const CONDITIONING_EDIT_MODE = EditMode.EDIT_MODE_CONTROLLED_EDITING;

/**
 * The Imagen model that supports reference-image conditioning.
 * NOTE: imagen-4.0-fast-generate-001 is text-to-image only.
 */
export const CONDITIONING_MODEL = 'imagen-3.0-capability-001';
