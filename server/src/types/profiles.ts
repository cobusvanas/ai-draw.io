// ─── Material Types ────────────────────────────────────────────────────────────

export type FloorMaterial =
  | 'polished_concrete'
  | 'hardwood_oak'
  | 'hardwood_walnut'
  | 'marble_white'
  | 'marble_black'
  | 'terrazzo'
  | 'ceramic_tile'
  | 'herringbone_parquet'
  | 'resin_epoxy'
  | 'stone_slate'
  | 'vinyl_plank';

export type WallMaterial =
  | 'painted_white'
  | 'painted_warm_grey'
  | 'painted_charcoal'
  | 'raw_concrete'
  | 'exposed_brick'
  | 'lime_plaster'
  | 'wood_paneling_vertical'
  | 'wood_paneling_horizontal'
  | 'stone_cladding'
  | 'fluted_panel'
  | 'wallpaper_textured'
  | 'mirror_panel'
  | 'glass_partition';

export type CeilingMaterial =
  | 'painted_white'
  | 'exposed_services'
  | 'exposed_timber_beams'
  | 'coffered'
  | 'acoustic_panel'
  | 'stretch_ceiling'
  | 'painted_dark'
  | 'vaulted_plaster'
  | 'black_grid';

export type CounterMaterial =
  | 'marble_white'
  | 'marble_grey'
  | 'terrazzo'
  | 'solid_oak'
  | 'solid_walnut'
  | 'polished_concrete'
  | 'glass_with_led'
  | 'brushed_steel'
  | 'painted_mdf'
  | 'stone_granite';

export type ShelvingMaterial =
  | 'natural_oak'
  | 'walnut_veneer'
  | 'painted_white_mdf'
  | 'powder_coated_steel'
  | 'raw_steel'
  | 'glass_shelving'
  | 'acrylic'
  | 'marble_slab'
  | 'reclaimed_wood';

export type FeatureWallMaterial =
  | 'exposed_brick'
  | 'stone_mosaic'
  | 'living_plant_wall'
  | 'textured_plaster'
  | 'wood_slat_vertical'
  | 'metal_mesh'
  | 'geometric_tile'
  | 'backlit_onyx'
  | 'concrete_panel'
  | 'wallpaper_mural';

// ─── Lighting Presets ──────────────────────────────────────────────────────────

export type LightingPreset =
  | 'warm_retail'         // 3000–3500K, warm amber ambient
  | 'neutral_commercial'  // 4000K, even balanced commercial
  | 'luxury_spotlight'    // dramatic accent, dark ambient
  | 'natural_daylight'    // storefront glazing dominant, cool 5500K
  | 'evening_ambient'     // warm low-light, atmospheric
  | 'gallery_white';      // 4500K, even white wash, museum-quality

// ─── Design Styles ────────────────────────────────────────────────────────────

export type DesignStyle =
  | 'minimalist'
  | 'industrial'
  | 'luxury_boutique'
  | 'scandinavian'
  | 'contemporary_retail'
  | 'japandi'
  | 'art_deco'
  | 'biophilic'
  | 'maximalist';

// ─── Rendering Controls ───────────────────────────────────────────────────────

export type PhotorealisticLevel = 'concept' | 'standard' | 'high' | 'ultra';
export type TextureSharpness    = 'soft' | 'standard' | 'sharp' | 'ultra_sharp';
export type DepthOfField        = 'none' | 'subtle' | 'moderate' | 'strong';
export type ReflectionIntensity = 'none' | 'subtle' | 'moderate' | 'strong';
export type ShadowSoftness      = 'hard' | 'medium' | 'soft' | 'diffused';
export type AspectRatio         = '16:9' | '4:3' | '1:1' | '9:16';

// ─── Main Fields Interface ─────────────────────────────────────────────────────

export interface RenderTemplateFields {
  // ── Space Identity ──────────────────────────────────────────────────────────
  /** e.g. "women's fashion boutique", "specialty coffee shop", "jewellery store" */
  shopType?: string;
  /** Brief concept description — supports Gemini spatial context */
  spaceDescription?: string;

  // ── Material Mapping ────────────────────────────────────────────────────────
  floorMaterial?:       FloorMaterial;
  wallMaterial?:        WallMaterial;
  ceilingMaterial?:     CeilingMaterial;
  counterMaterial?:     CounterMaterial;
  shelvingMaterial?:    ShelvingMaterial;
  featureWallMaterial?: FeatureWallMaterial;
  /** Free text: accent materials, decorative props, accessories */
  decorativeMaterials?: string;

  // ── Style Profile (mood board analysis result) ───────────────────────────────
  styleProfile?: StyleProfile;

  // ── Lighting ─────────────────────────────────────────────────────────────────
  lightingPreset: LightingPreset;
  /** Optional lighting override notes e.g. "add neon sign behind counter" */
  lightingNotes?: string;

  // ── Camera ───────────────────────────────────────────────────────────────────
  // Camera angle is defined by the uploaded wireframe — no preset needed.
  aspectRatio?:  AspectRatio;

  // ── Design Style ─────────────────────────────────────────────────────────────
  designStyle?: DesignStyle;
  /** e.g. "warm earth tones with brass accents", "monochrome black and white" */
  colorScheme?: string;
  /** e.g. "Aesop store aesthetic", "Muji retail concept" */
  architecturalReference?: string;

  // ── Rendering Controls ───────────────────────────────────────────────────────
  photorealisticLevel?: PhotorealisticLevel;
  textureSharpness?:    TextureSharpness;
  depthOfField?:        DepthOfField;
  reflectionIntensity?: ReflectionIntensity;
  shadowSoftness?:      ShadowSoftness;
  /**
   * Seed value for render reproducibility. Stored on the job record.
   * Embedded in the orchestration context so the same seed produces
   * consistent Gemini enhancement output when re-rendered.
   */
  seed?: number | null;

  // ── Negative Prompt ──────────────────────────────────────────────────────────
  negativePrompt?: string;
}

// ─── Style Profile ─────────────────────────────────────────────────────────────

export interface StyleProfile {
  furniture_style: string;
  material_palette: string;
  colour_range: string;
  spatial_density: 'sparse' | 'moderate' | 'layered';
  seed: number;
  raw_prompt_fragment: string;
}

// ─── Backward-compatibility alias ─────────────────────────────────────────────
// Allows existing imports of ProfileFields to keep compiling while callers migrate.
/** @deprecated Use RenderTemplateFields */
export type ProfileFields = RenderTemplateFields;
