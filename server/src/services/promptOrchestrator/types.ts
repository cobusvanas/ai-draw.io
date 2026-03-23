import type { RenderTemplateFields } from '../../types/profiles';

// ─── Target Models ────────────────────────────────────────────────────────────

export type TargetModel = 'imagen-4-fast';

// ─── Render Override ──────────────────────────────────────────────────────────
// Ad-hoc, per-generation overrides that are NOT saved to the template.

export interface SceneInput {
  /** Free-text scene addition layered on top of the template fields. */
  scene?: string;
  /** Mood/atmosphere override (merged with template designStyle). */
  mood?: string;
  /** Any extra detail that doesn't fit another field. */
  additionalDetails?: string;
}

// ─── Orchestration Request ────────────────────────────────────────────────────

export interface OrchestrationRequest {
  /** Saved template fields (required). */
  fields: Partial<RenderTemplateFields>;
  /**
   * Presigned S3 URL for the uploaded wireframe/layout image.
   * When provided the layout analyzer will use Gemini multimodal to extract
   * spatial context that feeds into the render plan.
   */
  wireframeUrl?: string;
  /** Optional per-render overrides. */
  sceneInput?: SceneInput;
  /** Which image model to target. Defaults to 'imagen-4-fast'. */
  targetModel: TargetModel;
  /** Fine-grained control flags. */
  options?: OrchestrationOptions;
}

export interface OrchestrationOptions {
  /**
   * Skip Gemini AI enhancement and use the deterministic template-assembled
   * prompt directly. Faster; useful for bulk testing or quota exhaustion.
   */
  skipAiEnhancement?: boolean;
  /**
   * Skip wireframe layout analysis even if wireframeUrl is provided.
   * The render plan will be built from template fields only.
   */
  skipLayoutAnalysis?: boolean;
}

// ─── PBR Material Specification ───────────────────────────────────────────────
// Physically-based rendering descriptor for a single material surface.
// Used inside the RenderPlan for deterministic, consistent material language.

export interface PBRMaterialSpec {
  /** Human-readable material name for logging and debugging. */
  name: string;
  /** Surface roughness level (affects specular highlight breadth). */
  roughness: 'smooth' | 'low' | 'medium' | 'high' | 'very_high';
  /** Metallic quality of the surface (affects reflectivity type). */
  metalness: 'none' | 'low' | 'medium' | 'high';
  /**
   * How this material behaves under the scene's lighting.
   * e.g. "reflects ambient light as a soft diffuse glow", "catches direct
   * highlights as sharp specular spikes".
   */
  lightInteraction: string;
  /**
   * The pre-crafted Imagen-optimised descriptive phrase for this material.
   * Drawn from the token dictionary — verbatim use ensures reproducibility.
   */
  imagenPhrase: string;
}

// ─── Spatial Analysis ─────────────────────────────────────────────────────────
// Output of the layout analyzer. Derived from Gemini multimodal wireframe
// analysis, or from a minimal default when no wireframe is provided.

export interface SpatialAnalysis {
  /** True if a wireframe/layout image was successfully analyzed. */
  hasWireframe: boolean;
  /**
   * Distinct functional zones identified in the layout.
   * e.g. ["entry zone", "display area", "service counter", "fitting rooms"]
   */
  zones: string[];
  /**
   * The dominant camera perspective implied by the layout geometry.
   * e.g. "entrance_perspective", "corner_perspective"
   */
  impliedPerspective?: string;
  /**
   * Observed primary circulation path through the space.
   * e.g. "linear front-to-back", "L-shaped", "perimeter loop"
   */
  circulationPath?: string;
  /**
   * Notable structural features detected.
   * e.g. ["full-height glazing on street facade", "central column grid", "mezzanine level"]
   */
  structuralElements: string[];
  /**
   * Free-text spatial context injected into the render plan.
   * Provides Gemini with layout-aware grounding during prompt synthesis.
   */
  layoutNotes: string;
}

// ─── Render Plan ──────────────────────────────────────────────────────────────
// The structured intermediate representation produced after field resolution
// and layout analysis. Feeds the prompt synthesizer.

export interface RenderPlanMaterials {
  floor?: PBRMaterialSpec;
  walls?: PBRMaterialSpec;
  ceiling?: PBRMaterialSpec;
  counter?: PBRMaterialSpec;
  shelving?: PBRMaterialSpec;
  featureWall?: PBRMaterialSpec;
  decorativeNotes?: string;
}

export interface RenderPlan {
  /** Schema version for forward-compatibility. */
  version: '1.0';
  /** Space type / shop category. Optional — omitted when not provided. */
  spaceType?: string;
  /** Optional free-text space concept description. */
  spaceDescription?: string;
  /** Spatial context derived from layout analysis. */
  spatialContext: SpatialAnalysis;
  /** Resolved PBR material specs for all active surfaces. */
  materials: RenderPlanMaterials;
  lighting: {
    /** Lighting preset enum value. */
    preset: string;
    /** Imagen-optimised lighting description from token dictionary. */
    imagenDescription: string;
    /** Approximate colour temperature string for context. */
    colourTemperature?: string;
    /** User-provided lighting override notes. */
    notes?: string;
  };
  camera: {
    /** Camera preset enum value. */
    preset: string;
    /** Imagen-optimised camera description from token dictionary. */
    imagenDescription: string;
    /** Output aspect ratio, e.g. "16:9". */
    aspectRatio: string;
  };
  style?: {
    /** Design style enum value. */
    designStyle: string;
    /** Imagen-optimised style description from token dictionary. */
    imagenDescription: string;
    /** Optional colour scheme override. */
    colourScheme?: string;
    /** Optional architectural reference. */
    architecturalReference?: string;
  };
  renderControls: {
    photorealisticLevel?: string;
    textureSharpness?: string;
    depthOfField?: string;
    reflectionIntensity?: string;
    shadowSoftness?: string;
  };
  /** Seed for reproducibility. null = random. */
  seed?: number | null;
  /** Real-time scene overrides passed at generation time. */
  sceneOverrides?: SceneInput;
  /** ISO timestamp when the plan was compiled. */
  compiledAt: string;
}

// ─── Orchestration Result ─────────────────────────────────────────────────────

export interface OrchestrationResult {
  /** The final, model-ready prompt string. */
  finalPrompt: string;
  /** Optional negative prompt formatted for the target model. */
  negativePrompt?: string;
  /** Aspect ratio string (e.g. "16:9"). */
  aspectRatio: string;
  /**
   * The deterministic, template-assembled prompt before AI enhancement.
   * Always present; used as fallback if AI enhancement fails.
   */
  assembledPrompt: string;
  /** True if Gemini AI enhancement was successfully applied. */
  aiEnhanced: boolean;
  /** The structured render plan that fed the prompt synthesizer. */
  renderPlan: RenderPlan;
  /** Non-fatal warnings generated during orchestration. */
  warnings: string[];
  /** Which model this prompt was formatted for. */
  model: TargetModel;
}

// ─── Pipeline Internals ───────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PromptSegment {
  /** Semantic category used for debugging / introspection. */
  category: string;
  /** The assembled text content of this segment. */
  content: string;
  /**
   * Ordering weight (higher = placed earlier in the prompt).
   * Space type = 10, quality signals = 2.
   */
  weight: number;
}

export interface AssembledPrompt {
  /** Individual segments before joining, sorted high-weight-first. */
  segments: PromptSegment[];
  /** Full joined prompt string. */
  raw: string;
}
