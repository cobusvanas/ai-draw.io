const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function authedRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('authToken');
  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string>),
    },
  }).then(async (res) => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data as T;
  });
}

// ─── Material Types ────────────────────────────────────────────────────────────

export type FloorMaterial =
  | 'polished_concrete' | 'hardwood_oak' | 'hardwood_walnut'
  | 'marble_white' | 'marble_black' | 'terrazzo' | 'ceramic_tile'
  | 'herringbone_parquet' | 'resin_epoxy' | 'stone_slate' | 'vinyl_plank';

export type WallMaterial =
  | 'painted_white' | 'painted_warm_grey' | 'painted_charcoal'
  | 'raw_concrete' | 'exposed_brick' | 'lime_plaster'
  | 'wood_paneling_vertical' | 'wood_paneling_horizontal'
  | 'stone_cladding' | 'fluted_panel' | 'wallpaper_textured'
  | 'mirror_panel' | 'glass_partition';

export type CeilingMaterial =
  | 'painted_white' | 'exposed_services' | 'exposed_timber_beams'
  | 'coffered' | 'acoustic_panel' | 'stretch_ceiling'
  | 'painted_dark' | 'vaulted_plaster' | 'black_grid';

export type CounterMaterial =
  | 'marble_white' | 'marble_grey' | 'terrazzo' | 'solid_oak'
  | 'solid_walnut' | 'polished_concrete' | 'glass_with_led'
  | 'brushed_steel' | 'painted_mdf' | 'stone_granite';

export type ShelvingMaterial =
  | 'natural_oak' | 'walnut_veneer' | 'painted_white_mdf'
  | 'powder_coated_steel' | 'raw_steel' | 'glass_shelving'
  | 'acrylic' | 'marble_slab' | 'reclaimed_wood';

export type FeatureWallMaterial =
  | 'exposed_brick' | 'stone_mosaic' | 'living_plant_wall'
  | 'textured_plaster' | 'wood_slat_vertical' | 'metal_mesh'
  | 'geometric_tile' | 'backlit_onyx' | 'concrete_panel' | 'wallpaper_mural';

export type LightingPreset =
  | 'warm_retail' | 'neutral_commercial' | 'luxury_spotlight'
  | 'natural_daylight' | 'evening_ambient' | 'gallery_white';


export type DesignStyle =
  | 'minimalist' | 'industrial' | 'luxury_boutique' | 'scandinavian'
  | 'contemporary_retail' | 'japandi' | 'art_deco' | 'biophilic' | 'maximalist';

export type PhotorealisticLevel = 'concept' | 'standard' | 'high' | 'ultra';
export type TextureSharpness    = 'soft' | 'standard' | 'sharp' | 'ultra_sharp';
export type DepthOfField        = 'none' | 'subtle' | 'moderate' | 'strong';
export type ReflectionIntensity = 'none' | 'subtle' | 'moderate' | 'strong';
export type ShadowSoftness      = 'hard' | 'medium' | 'soft' | 'diffused';
export type AspectRatio         = '16:9' | '4:3' | '1:1' | '9:16';

// ─── Main Fields Interface ─────────────────────────────────────────────────────

export interface RenderTemplateFields {
  shopType: string;
  spaceDescription?: string;

  floorMaterial?:       FloorMaterial;
  wallMaterial?:        WallMaterial;
  ceilingMaterial?:     CeilingMaterial;
  counterMaterial?:     CounterMaterial;
  shelvingMaterial?:    ShelvingMaterial;
  featureWallMaterial?: FeatureWallMaterial;
  decorativeMaterials?: string;

  lightingPreset: LightingPreset;
  lightingNotes?: string;

  // Camera angle is defined by the uploaded wireframe — no preset needed.
  aspectRatio?:  AspectRatio;

  designStyle: DesignStyle;
  colorScheme?: string;
  architecturalReference?: string;

  photorealisticLevel?: PhotorealisticLevel;
  textureSharpness?:    TextureSharpness;
  depthOfField?:        DepthOfField;
  reflectionIntensity?: ReflectionIntensity;
  shadowSoftness?:      ShadowSoftness;
  seed?:                number | null;

  negativePrompt?: string;
}

/** @deprecated Use RenderTemplateFields */
export type ProfileFields = RenderTemplateFields;

/** @deprecated mode concept removed; kept for build compatibility */
export type ProfileMode = 'basic' | 'advanced';

// ─── API Types ─────────────────────────────────────────────────────────────────

export interface InteriorRenderTemplate {
  id:           string;
  userId:       string;
  name:         string;
  description:  string | null;
  fields:       RenderTemplateFields;
  wireframeUrl: string | null;
  floorplanUrl: string | null;
  depthMapUrl:  string | null;
  createdAt:    string;
  updatedAt:    string;
}

/** @deprecated Use InteriorRenderTemplate */
export type PromptProfile = InteriorRenderTemplate;

export interface TemplateSummary {
  id:          string;
  name:        string;
  description: string | null;
  createdAt:   string;
  updatedAt:   string;
}

/** @deprecated Use TemplateSummary */
export type ProfileSummary = TemplateSummary;

export type TargetModel = 'imagen-4-fast';

export interface SceneInput {
  scene?: string;
  mood?: string;
  additionalDetails?: string;
}

export interface CompileOptions {
  sceneInput?: SceneInput;
  options?: { skipAiEnhancement?: boolean; skipLayoutAnalysis?: boolean };
}

export interface CompileResult {
  compiledPrompt:  string;
  assembledPrompt: string | null;
  negativePrompt:  string | null;
  aspectRatio:     string;
  renderPlan:      Record<string, unknown>;
  aiEnhanced:      boolean;
  warnings:        string[];
  wireframeUrl:    string | null;
}

export interface GenerateOptions {
  targetModel?: TargetModel;
  sceneInput?: SceneInput;
  options?: { skipAiEnhancement?: boolean; skipConditioning?: boolean };
  /** Pre-compiled data from a prior /compile call. Skips orchestration on the server. */
  previewData?: Omit<CompileResult, 'wireframeUrl'>;
}

export interface GenerateResult {
  jobId:           string;
  status:          string;
  imageUrl:        string | null;
  compiledPrompt:  string | null;
  assembledPrompt: string | null;
  aiEnhanced:      boolean;
  seed:            number | null;
  warnings:        string[];
  durationMs:      number | null;
  imagenDurationMs: number | null;
}

export interface SmartGenerateOptions {
  intent:        string;
  targetModel?:  TargetModel;
  templateId?:   string;
  templateName?: string;
}

export interface SmartGenerateResult {
  templateId:      string;
  templateName:    string;
  jobId:           string;
  status:          string;
  imageUrl:        string | null;
  compiledPrompt:  string | null;
  assembledPrompt: string | null;
  generatedFields: RenderTemplateFields;
  aiEnhanced:      boolean;
  seed:            number | null;
  warnings:        string[];
  durationMs:      number | null;
  imagenDurationMs: number | null;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const profileService = {
  list: () => authedRequest<TemplateSummary[]>('/profiles'),

  get: (id: string) => authedRequest<InteriorRenderTemplate>(`/profiles/${id}`),

  create: (body: {
    name: string;
    description?: string;
    fields: RenderTemplateFields;
    wireframeUrl?: string;
    floorplanUrl?: string;
    depthMapUrl?: string;
  }) => authedRequest<InteriorRenderTemplate>('/profiles', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  update: (id: string, body: {
    name?: string;
    description?: string;
    fields?: Partial<RenderTemplateFields>;
    wireframeUrl?: string;
    floorplanUrl?: string;
    depthMapUrl?: string;
  }) => authedRequest<InteriorRenderTemplate>(`/profiles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  }),

  delete: (id: string) =>
    authedRequest<{ message: string }>(`/profiles/${id}`, { method: 'DELETE' }),

  compile: (id: string, body: CompileOptions = {}) =>
    authedRequest<CompileResult>(`/profiles/${id}/compile`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  generate: (id: string, body: GenerateOptions = {}) =>
    authedRequest<GenerateResult>(`/profiles/${id}/generate`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  smartGenerate: (body: SmartGenerateOptions) =>
    authedRequest<SmartGenerateResult>('/profiles/smart-generate', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};
