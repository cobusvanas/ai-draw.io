import type {
  RenderTemplateFields,
  FloorMaterial, WallMaterial, CeilingMaterial,
  CounterMaterial, ShelvingMaterial, FeatureWallMaterial,
  LightingPreset, DesignStyle,
  PhotorealisticLevel, TextureSharpness, DepthOfField,
  ReflectionIntensity, ShadowSoftness,
} from '../../../types/profiles';
import type { SceneInput, AssembledPrompt, PromptSegment } from '../types';

// ─── Segment Weights ──────────────────────────────────────────────────────────
// Higher weight = placed earlier in the final prompt string.
// Imagen weights early tokens more heavily.

const W = {
  SPACE:     10,
  STYLE:      9,
  MATERIALS:  8,
  FIXTURES:   7,
  LIGHTING:   6,
  OVERRIDE:   5,
  RENDER:     3,
  QUALITY:    2,
} as const;

// ─── Material Token Dictionary ────────────────────────────────────────────────
// Each enum value maps to an Imagen-optimised descriptive phrase.
// Deterministic — same input always produces the same token.

const FLOOR_TOKENS: Record<FloorMaterial, string> = {
  polished_concrete:    'polished concrete floor with subtle aggregate texture and a soft reflective sheen',
  hardwood_oak:         'natural light oak hardwood flooring laid in a wide-plank pattern',
  hardwood_walnut:      'rich dark walnut hardwood flooring with deep grain detail',
  marble_white:         'white Carrara marble floor with fine grey veining',
  marble_black:         'black Nero Marquina marble floor with bright white veining',
  terrazzo:             'terrazzo floor with multicolour aggregate chips set in white cement',
  ceramic_tile:         'large-format 600×600mm matte ceramic tile floor in a grid pattern',
  herringbone_parquet:  'classic herringbone parquet wood flooring in warm honey tones',
  resin_epoxy:          'seamless high-gloss epoxy resin floor with a mirror-like surface',
  stone_slate:          'natural charcoal stone slate floor tiles with a riven surface',
  vinyl_plank:          'luxury vinyl plank flooring in a warm wood grain finish',
};

const WALL_TOKENS: Record<WallMaterial, string> = {
  painted_white:              'smooth white painted walls',
  painted_warm_grey:          'warm mid-grey painted walls',
  painted_charcoal:           'deep charcoal painted walls with a matte finish',
  raw_concrete:               'raw exposed concrete walls with natural board-form texture and tie holes',
  exposed_brick:              'exposed red brick walls with weathered lime mortar joints',
  lime_plaster:               'hand-applied lime plaster walls with a smooth undulating texture and warm tonal variation',
  wood_paneling_vertical:     'floor-to-ceiling vertical oak wood strip wall paneling',
  wood_paneling_horizontal:   'horizontal wide-board wood paneling with fine shadow reveal gaps',
  stone_cladding:             'natural stone wall cladding in irregular coursed sandstone',
  fluted_panel:               'fluted MDF wall panels with deep vertical shadow grooves in a painted finish',
  wallpaper_textured:         'textured wallpaper with a subtle embossed geometric pattern',
  mirror_panel:               'full-height bevelled mirror wall panels',
  glass_partition:            'full-height structural glass partition wall with slim steel framing',
};

const CEILING_TOKENS: Record<CeilingMaterial, string> = {
  painted_white:          'flat painted white ceiling',
  exposed_services:       'exposed ceiling with black-painted ductwork, conduit, and structural steel',
  exposed_timber_beams:   'exposed heavy timber ceiling beams with white painted infill panels between',
  coffered:               'coffered ceiling with deep recessed panels and shadow-line moulding',
  acoustic_panel:         'acoustic ceiling tiles suspended on a visible aluminium grid',
  stretch_ceiling:        'seamless matte stretch ceiling with concealed perimeter track',
  painted_dark:           'dark painted ceiling receding above the bright retail floor below',
  vaulted_plaster:        'gently vaulted plaster ceiling with a smooth curved transition to the walls',
  black_grid:             'black steel grid ceiling system with an open plenum visible above',
};

const COUNTER_TOKENS: Record<CounterMaterial, string> = {
  marble_white:       'white marble service counter with a waterfall edge and subtly veined surface',
  marble_grey:        'grey veined marble counter with a polished honed finish',
  terrazzo:           'terrazzo counter with brass edge banding and a smooth polished surface',
  solid_oak:          'solid oak timber service counter with a hand-oiled natural finish',
  solid_walnut:       'solid walnut timber counter with an oiled dark-toned finish',
  polished_concrete:  'cast polished concrete counter with a smooth monolithic surface',
  glass_with_led:     'glass display counter with internal LED strip illumination showcasing product within',
  brushed_steel:      'brushed stainless steel commercial counter surface',
  painted_mdf:        'smooth painted MDF counter with crisp edges in a custom brand colour',
  stone_granite:      'black polished granite counter surface with fine mineral detail',
};

const SHELVING_TOKENS: Record<ShelvingMaterial, string> = {
  natural_oak:          'floating natural oak wood shelves with visible grain and exposed steel brackets',
  walnut_veneer:        'dark walnut veneer shelving units with integrated toe-kick detail',
  painted_white_mdf:    'painted white MDF floating shelves with concealed fixings',
  powder_coated_steel:  'powder-coated steel industrial shelving system with adjustable uprights',
  raw_steel:            'raw steel tube and reclaimed plank open shelving',
  glass_shelving:       'clear glass shelves on polished chrome standoff brackets',
  acrylic:              'clear acrylic display shelving with a clean invisible aesthetic',
  marble_slab:          'slab marble shelving supported on brushed steel wall brackets',
  reclaimed_wood:       'reclaimed solid wood plank shelving with visible nail holes and aged patina',
};

const FEATURE_WALL_TOKENS: Record<FeatureWallMaterial, string> = {
  exposed_brick:    'feature wall of exposed distressed brick with raw mortar and textural depth',
  stone_mosaic:     'decorative hand-laid stone mosaic feature wall in an organic pattern',
  living_plant_wall:'lush vertical living plant wall with dense foliage and integrated drip irrigation',
  textured_plaster: 'sculptural textured plaster feature wall with dimensional hand-applied relief pattern',
  wood_slat_vertical:'vertical wood slat feature wall with deep shadow reveals between each strip',
  metal_mesh:       'perforated corten steel mesh feature wall panel with aged amber patina',
  geometric_tile:   'handmade geometric terracotta tile feature wall in earthy tones',
  backlit_onyx:     'translucent onyx stone panel feature wall backlit to glow with amber warmth',
  concrete_panel:   'smooth off-form concrete panel feature wall with a brushed grey finish',
  wallpaper_mural:  'full-wall bespoke illustrated mural on premium wallpaper',
};

// ─── Lighting Preset Tokens ───────────────────────────────────────────────────

const LIGHTING_TOKENS: Record<LightingPreset, string> = {
  warm_retail:
    'bathed in warm retail lighting at 3000–3500K, casting an inviting amber glow across merchandise ' +
    'and creating comfortable shadow gradients on surfaces',
  neutral_commercial:
    'illuminated by neutral 4000K commercial LED lighting with even, balanced illumination ' +
    'across the full retail floor and display areas',
  luxury_spotlight:
    'dramatically lit with tight beam accent spotlights picking out key display objects from a dark ' +
    'ambient surround, creating strong contrast between illuminated focal points and deep shadow zones',
  natural_daylight:
    'flooded with bright natural daylight at 5500K streaming through large storefront glazing, ' +
    'casting crisp architectural shadows from structural elements across the floor',
  evening_ambient:
    'softly lit with warm evening ambient lighting at 2700K, layered accent lights creating intimate ' +
    'pools of warmth, the darkening sky visible through glazing adding atmospheric depth',
  gallery_white:
    'illuminated with museum-quality gallery lighting at 4500K providing an even, shadow-free white ' +
    'wash across all surfaces, optimised for displaying products and materials at their truest colour',
};

// ─── Design Style Tokens ──────────────────────────────────────────────────────

const DESIGN_STYLE_TOKENS: Record<DesignStyle, string> = {
  minimalist:
    'minimalist design language with clean geometric lines, a restrained monochromatic material palette, ' +
    'generous negative space, and precise millwork detailing',
  industrial:
    'industrial aesthetic with raw exposed materials, visible structural steel, Edison-bulb pendant ' +
    'lighting, metal fixtures, and an urban warehouse character',
  luxury_boutique:
    'luxury boutique interior with premium bespoke finishes, custom millwork joinery, refined proportions, ' +
    'soft uplighting, and an atmosphere of exclusivity and calm sophistication',
  scandinavian:
    'Scandinavian design with an emphasis on natural light, honest organic materials, functional simplicity, ' +
    'warm neutral tones, and understated hand-crafted quality',
  contemporary_retail:
    'clean contemporary retail design with efficient display systems, modern brand presentation, ' +
    'commercial-grade material quality, and an open approachable floor plan',
  japandi:
    'Japandi interior fusing Japanese minimalism with Scandinavian warmth, wabi-sabi textural surfaces, ' +
    'natural materials in muted earth tones, and a serene meditative restraint',
  art_deco:
    'Art Deco inspired interior with bold geometric symmetry, metallic gold and black accents, ' +
    'rich jewel-tone colours, stepped moulding profiles, and glamorous detailing',
  biophilic:
    'biophilic design integrating abundant living plants, natural stone and timber, organic curved forms, ' +
    'and a strong sensory connection to the natural world within the retail environment',
  maximalist:
    'maximalist design with bold saturated colours, layered eclectic patterns, richly textured surfaces, ' +
    'abundant decorative objects, and an exuberant celebratory visual energy',
};

// ─── Render Quality Tokens ────────────────────────────────────────────────────

const PHOTOREALISM_TOKENS: Record<PhotorealisticLevel, string> = {
  concept: 'architectural concept render quality with clear spatial intent',
  standard: 'photorealistic architectural visualisation, professional quality',
  high: 'high-fidelity photorealistic render with accurate material representation',
  ultra: 'ultra-photorealistic CGI render indistinguishable from professional architectural photography',
};

const TEXTURE_TOKENS: Record<TextureSharpness, string> = {
  soft:        'soft texture rendering',
  standard:    'accurate surface texture detail',
  sharp:       'crisp sharp surface texture and material detail',
  ultra_sharp: 'ultra-sharp 8K surface texture resolution',
};

const DOF_TOKENS: Record<DepthOfField, string> = {
  none:     '',
  subtle:   'subtle depth of field with gentle background softening',
  moderate: 'moderate depth of field separating foreground from background',
  strong:   'strong cinematic depth of field with pronounced background blur',
};

const REFLECTION_TOKENS: Record<ReflectionIntensity, string> = {
  none:     '',
  subtle:   'subtle surface reflections',
  moderate: 'accurate mid-level surface reflectivity and specular highlights',
  strong:   'strong mirror-like surface reflections with accurate ray-traced clarity',
};

const SHADOW_TOKENS: Record<ShadowSoftness, string> = {
  hard:     'hard-edged architectural shadows',
  medium:   'medium-soft shadows with natural penumbra',
  soft:     'soft diffused shadows blending gently into lit surfaces',
  diffused: 'fully diffused shadowless ambient lighting',
};

// ─── Assembly Stage ───────────────────────────────────────────────────────────

/**
 * Stage 2 of the orchestration pipeline.
 *
 * Deterministically assembles a structured architectural render prompt from
 * `RenderTemplateFields` and optional `SceneInput`. No AI calls are made here —
 * the result is always reproducible from the same inputs.
 *
 * Token dictionary ensures consistent material and preset language across renders.
 * The assembled prompt serves as:
 *  1. Input context for Gemini AI enhancement.
 *  2. Fallback if AI enhancement is skipped or fails.
 */
export function assemblePrompt(
  fields: Partial<RenderTemplateFields>,
  sceneInput?: SceneInput,
): AssembledPrompt {
  const segments: PromptSegment[] = [];

  // ── 1. Space type (weight 10) ────────────────────────────────────────────────
  const spaceLabel = fields.shopType?.trim() || 'interior space';
  const spaceParts: string[] = [spaceLabel];
  if (fields.spaceDescription?.trim()) spaceParts.push(fields.spaceDescription.trim());
  push(segments, 'space', `Interior of a ${spaceParts.join(' — ')}`, W.SPACE);

  // ── 2. Design style (weight 9) ────────────────────────────────────────────────
  const styleTokens: string[] = [];
  if (fields.designStyle) styleTokens.push(DESIGN_STYLE_TOKENS[fields.designStyle]);
  if (fields.colorScheme?.trim()) styleTokens.push(`colour scheme: ${fields.colorScheme.trim()}`);
  if (fields.architecturalReference?.trim()) {
    styleTokens.push(`referencing the aesthetic of ${fields.architecturalReference.trim()}`);
  }
  if (styleTokens.length) push(segments, 'style', styleTokens.join(', '), W.STYLE);

  // ── 3. Material palette (weight 8) ───────────────────────────────────────────
  const matParts: string[] = [];
  if (fields.floorMaterial)   matParts.push(FLOOR_TOKENS[fields.floorMaterial]);
  if (fields.wallMaterial)    matParts.push(WALL_TOKENS[fields.wallMaterial]);
  if (fields.ceilingMaterial) matParts.push(CEILING_TOKENS[fields.ceilingMaterial]);
  if (matParts.length) push(segments, 'materials', matParts.join('; '), W.MATERIALS);

  // ── 4. Fixtures (weight 7) ────────────────────────────────────────────────────
  const fixParts: string[] = [];
  if (fields.counterMaterial)      fixParts.push(COUNTER_TOKENS[fields.counterMaterial]);
  if (fields.shelvingMaterial)     fixParts.push(SHELVING_TOKENS[fields.shelvingMaterial]);
  if (fields.featureWallMaterial)  fixParts.push(FEATURE_WALL_TOKENS[fields.featureWallMaterial]);
  if (fields.decorativeMaterials?.trim()) {
    fixParts.push(`decorative elements: ${fields.decorativeMaterials.trim()}`);
  }
  if (fixParts.length) push(segments, 'fixtures', fixParts.join('; '), W.FIXTURES);

  // ── 5. Lighting (weight 6) ────────────────────────────────────────────────────
  const lightParts: string[] = [];
  if (fields.lightingPreset) lightParts.push(LIGHTING_TOKENS[fields.lightingPreset]);
  if (fields.lightingNotes?.trim()) lightParts.push(fields.lightingNotes.trim());
  if (lightParts.length) push(segments, 'lighting', lightParts.join('; '), W.LIGHTING);

  // ── 6. Render-time overrides (weight 4) ───────────────────────────────────────
  const overrideParts: string[] = [];
  if (sceneInput?.scene?.trim())             overrideParts.push(sceneInput.scene.trim());
  if (sceneInput?.mood?.trim())              overrideParts.push(`${sceneInput.mood.trim()} atmosphere`);
  if (sceneInput?.additionalDetails?.trim()) overrideParts.push(sceneInput.additionalDetails.trim());
  if (overrideParts.length) push(segments, 'override', overrideParts.join(', '), W.OVERRIDE);

  // ── 8. Render controls (weight 3) ─────────────────────────────────────────────
  const renderParts: string[] = [];
  if (fields.depthOfField        && fields.depthOfField        !== 'none') {
    renderParts.push(DOF_TOKENS[fields.depthOfField]);
  }
  if (fields.reflectionIntensity && fields.reflectionIntensity !== 'none') {
    renderParts.push(REFLECTION_TOKENS[fields.reflectionIntensity]);
  }
  if (fields.shadowSoftness) renderParts.push(SHADOW_TOKENS[fields.shadowSoftness]);
  if (renderParts.length) push(segments, 'render', renderParts.join(', '), W.RENDER);

  // ── 9. Quality signals (weight 2, always last) ────────────────────────────────
  const qualParts: string[] = [];
  if (fields.photorealisticLevel) {
    qualParts.push(PHOTOREALISM_TOKENS[fields.photorealisticLevel]);
  }
  if (fields.textureSharpness) qualParts.push(TEXTURE_TOKENS[fields.textureSharpness]);
  if (!qualParts.length) qualParts.push('photorealistic architectural visualisation, professional quality');
  push(segments, 'quality', qualParts.join(', '), W.QUALITY);

  // ── Sort by weight (descending) and join ──────────────────────────────────────
  segments.sort((a, b) => b.weight - a.weight);
  const raw = segments.map((s) => s.content).join('. ');

  return { segments, raw };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function push(
  segments: PromptSegment[],
  category: string,
  content: string,
  weight: number,
): void {
  const trimmed = content.trim();
  if (trimmed) segments.push({ category, content: trimmed, weight });
}
