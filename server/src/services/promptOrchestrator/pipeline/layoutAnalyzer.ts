import type { SpatialAnalysis } from '../types';
import { callGeminiWithImage } from '../../gemini/client';
import { withRetry } from '../../gemini/retry';

// ─── Layout Analysis System Prompt ───────────────────────────────────────────

const LAYOUT_ANALYSIS_SYSTEM_PROMPT = `You are an expert architectural spatial analyst specialising in retail and commercial interior layouts. Your task is to analyse a wireframe, floorplan, or layout sketch image and extract precise spatial information to guide a photorealistic interior render.

You MUST return ONLY a valid JSON object — no markdown fencing, no explanation.

The JSON must match this exact schema:

{
  "zones": ["array of distinct functional zones identified, e.g. 'entry zone', 'display area', 'service counter', 'fitting rooms', 'cash wrap'"],
  "impliedPerspective": "The camera perspective best suited to this layout. One of: entrance_perspective | corner_perspective | counter_focus | wide_24mm_overview | eye_level_35mm | top_down_plan",
  "circulationPath": "Primary customer circulation path. e.g. 'linear front-to-back', 'L-shaped perimeter', 'central island loop', 'pinwheel'",
  "structuralElements": ["array of notable structural features, e.g. 'full-height glazing on street facade', 'central load-bearing column', 'mezzanine level', 'double-height void', 'skylight opening'"],
  "layoutNotes": "A single paragraph (2–4 sentences) describing the spatial organisation, proportions, and layout logic. This text is used verbatim in the render plan to ground the image generation model."
}

RULES:
1. Only describe what you can actually observe in the image — do not invent zones or features.
2. "zones" must be an array of at least 1 string. Use plain English zone names.
3. "impliedPerspective" must be exactly one of the 6 enum values listed.
4. "circulationPath" should be concise (under 10 words).
5. "structuralElements" may be an empty array if no distinctive structural features are visible.
6. "layoutNotes" must be 2–4 sentences maximum. Focus on spatial relationships and proportions, not aesthetics.
7. Output ONLY the JSON object. No preamble, no explanation, no markdown.`;

// ─── Default Spatial Analysis (no wireframe) ─────────────────────────────────
// Used when no wireframe URL is provided or when analysis fails.

const DEFAULT_SPATIAL_ANALYSIS: Omit<SpatialAnalysis, 'hasWireframe'> = {
  zones: ['retail floor', 'service counter'],
  structuralElements: [],
  layoutNotes:
    'Standard retail interior with a clear retail floor and service counter arrangement. ' +
    'No wireframe was provided; spatial context is inferred from the template fields alone.',
};

// ─── Wireframe Fetcher ────────────────────────────────────────────────────────

async function fetchImageAsBase64(url: string): Promise<{ data: string; mimeType: string }> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch wireframe image from URL (HTTP ${response.status}). ` +
      'Ensure the URL is accessible from the server environment.',
    );
  }

  const contentType = response.headers.get('content-type') ?? 'image/jpeg';
  // Normalise to a supported MIME type
  const mimeType = contentType.startsWith('image/png')
    ? 'image/png'
    : contentType.startsWith('image/webp')
    ? 'image/webp'
    : 'image/jpeg';

  const buffer = await response.arrayBuffer();
  const data = Buffer.from(buffer).toString('base64');
  return { data, mimeType };
}

// ─── Layout Analyzer ─────────────────────────────────────────────────────────

/**
 * Stage 3 of the orchestration pipeline (optional).
 *
 * When a wireframeUrl is present, fetches the image, sends it to Gemini Flash
 * multimodal, and parses the structured JSON spatial analysis.
 *
 * If analysis fails for any reason (network error, Gemini quota, parse failure)
 * the function returns a default SpatialAnalysis with `hasWireframe: false` so
 * the pipeline can continue gracefully — a warning is returned via the
 * `warning` field on the result.
 *
 * @param wireframeUrl Presigned S3 URL or any accessible image URL.
 * @param timeoutMs    Per-request Gemini timeout. @default 18_000
 */
export async function analyzeLayout(
  wireframeUrl: string,
  timeoutMs = 18_000,
): Promise<{ analysis: SpatialAnalysis; warning?: string }> {
  let imageData: { data: string; mimeType: string };

  // ── Fetch the image ─────────────────────────────────────────────────────────
  try {
    imageData = await fetchImageAsBase64(wireframeUrl);
  } catch (fetchError) {
    const reason = fetchError instanceof Error ? fetchError.message : String(fetchError);
    return {
      analysis: { hasWireframe: false, ...DEFAULT_SPATIAL_ANALYSIS },
      warning: `Layout analysis skipped — could not fetch wireframe image: ${reason}`,
    };
  }

  // ── Call Gemini multimodal ──────────────────────────────────────────────────
  let rawResponse: string;
  try {
    rawResponse = await withRetry(
      () =>
        callGeminiWithImage(
          imageData.data,
          'Analyse this architectural layout image and return the JSON spatial analysis.',
          {
            systemInstruction: LAYOUT_ANALYSIS_SYSTEM_PROMPT,
            temperature: 0.15, // Low temperature for structured factual extraction
            timeoutMs,
            imageMimeType: imageData.mimeType,
          },
        ),
      { maxAttempts: 2, baseDelayMs: 500 },
    );
  } catch (geminiError) {
    const reason = geminiError instanceof Error ? geminiError.message : String(geminiError);
    return {
      analysis: { hasWireframe: false, ...DEFAULT_SPATIAL_ANALYSIS },
      warning: `Layout analysis skipped — Gemini call failed: ${reason}`,
    };
  }

  // ── Parse the JSON response ─────────────────────────────────────────────────
  try {
    const stripped = rawResponse
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();

    const parsed = JSON.parse(stripped);

    // Basic shape validation
    if (!Array.isArray(parsed.zones) || parsed.zones.length === 0) {
      throw new Error('Missing or empty "zones" array in response');
    }
    if (typeof parsed.layoutNotes !== 'string' || !parsed.layoutNotes.trim()) {
      throw new Error('Missing "layoutNotes" string in response');
    }

    const analysis: SpatialAnalysis = {
      hasWireframe: true,
      zones: parsed.zones.filter((z: unknown) => typeof z === 'string'),
      impliedPerspective: typeof parsed.impliedPerspective === 'string'
        ? parsed.impliedPerspective
        : undefined,
      circulationPath: typeof parsed.circulationPath === 'string'
        ? parsed.circulationPath
        : undefined,
      structuralElements: Array.isArray(parsed.structuralElements)
        ? parsed.structuralElements.filter((e: unknown) => typeof e === 'string')
        : [],
      layoutNotes: parsed.layoutNotes.trim(),
    };

    return { analysis };
  } catch (parseError) {
    const reason = parseError instanceof Error ? parseError.message : String(parseError);
    return {
      analysis: { hasWireframe: false, ...DEFAULT_SPATIAL_ANALYSIS },
      warning: `Layout analysis skipped — failed to parse Gemini response: ${reason}`,
    };
  }
}

/**
 * Returns a default SpatialAnalysis for use when no wireframe is provided.
 * The render plan assembler calls this to ensure the plan always has a
 * spatialContext, even without layout image input.
 */
export function getDefaultSpatialAnalysis(): SpatialAnalysis {
  return { hasWireframe: false, ...DEFAULT_SPATIAL_ANALYSIS };
}
