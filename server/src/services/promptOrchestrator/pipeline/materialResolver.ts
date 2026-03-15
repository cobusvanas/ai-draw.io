import type {
  FloorMaterial, WallMaterial, CeilingMaterial,
  CounterMaterial, ShelvingMaterial, FeatureWallMaterial,
} from '../../../types/profiles';
import type { PBRMaterialSpec } from '../types';

// ─── PBR Material Dictionary ───────────────────────────────────────────────────
// Each enum value maps to a full PBRMaterialSpec.
// The `imagenPhrase` fields are identical to the token dictionary in assemble.ts
// to guarantee consistency between the deterministic and AI-enhanced paths.
// The PBR attributes (roughness, metalness, lightInteraction) are used by the
// render plan to give Gemini's prompt synthesizer richer material context.

// ─── Floor Materials ──────────────────────────────────────────────────────────

const FLOOR_PBR: Record<FloorMaterial, PBRMaterialSpec> = {
  polished_concrete: {
    name: 'Polished Concrete',
    roughness: 'low',
    metalness: 'none',
    lightInteraction: 'reflects ambient light as a broad, soft specular sweep; subtle aggregate visible under raking light',
    imagenPhrase: 'polished concrete floor with subtle aggregate texture and a soft reflective sheen',
  },
  hardwood_oak: {
    name: 'Oak Hardwood (Wide Plank)',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'diffuse warm reflectance; grain catches directional light with soft sheen',
    imagenPhrase: 'natural light oak hardwood flooring laid in a wide-plank pattern',
  },
  hardwood_walnut: {
    name: 'Walnut Hardwood',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'deep warm diffuse reflectance; grain detail enriched under directional accent light',
    imagenPhrase: 'rich dark walnut hardwood flooring with deep grain detail',
  },
  marble_white: {
    name: 'White Carrara Marble',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'high specular reflectance; veining creates subtle tonal variation under diffuse light',
    imagenPhrase: 'white Carrara marble floor with fine grey veining',
  },
  marble_black: {
    name: 'Black Nero Marquina Marble',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'high specular reflectance with dramatic contrast; white veining glows under directional light',
    imagenPhrase: 'black Nero Marquina marble floor with bright white veining',
  },
  terrazzo: {
    name: 'Terrazzo',
    roughness: 'low',
    metalness: 'none',
    lightInteraction: 'semi-specular ground matrix with matte aggregate chips creating varied surface reflectance',
    imagenPhrase: 'terrazzo floor with multicolour aggregate chips set in white cement',
  },
  ceramic_tile: {
    name: 'Large-Format Ceramic Tile',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'matte-diffuse surface with slight specular at glancing angles; grout lines create shadow grid',
    imagenPhrase: 'large-format 600×600mm matte ceramic tile floor in a grid pattern',
  },
  herringbone_parquet: {
    name: 'Herringbone Parquet',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'anisotropic wood grain reflectance shifts direction across the herringbone pattern',
    imagenPhrase: 'classic herringbone parquet wood flooring in warm honey tones',
  },
  resin_epoxy: {
    name: 'High-Gloss Epoxy Resin',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'near-mirror specular reflectance; reflects ceiling and fixtures as clear inverted image',
    imagenPhrase: 'seamless high-gloss epoxy resin floor with a mirror-like surface',
  },
  stone_slate: {
    name: 'Natural Slate',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'strong diffuse scatter with riven surface catching directional light as textural shadow detail',
    imagenPhrase: 'natural charcoal stone slate floor tiles with a riven surface',
  },
  vinyl_plank: {
    name: 'Luxury Vinyl Plank',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'semi-matte diffuse reflectance with slight sheen; wood grain embossing visible at low angles',
    imagenPhrase: 'luxury vinyl plank flooring in a warm wood grain finish',
  },
};

// ─── Wall Materials ───────────────────────────────────────────────────────────

const WALL_PBR: Record<WallMaterial, PBRMaterialSpec> = {
  painted_white: {
    name: 'White Painted Wall',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'diffuse lambertian reflectance; acts as a secondary light source bouncing ambient fill',
    imagenPhrase: 'smooth white painted walls',
  },
  painted_warm_grey: {
    name: 'Warm Grey Painted Wall',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'warm diffuse reflectance; absorbs some short-wavelength light creating cosy ambient fill',
    imagenPhrase: 'warm mid-grey painted walls',
  },
  painted_charcoal: {
    name: 'Charcoal Painted Wall',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'strong light absorption; accent lights create dramatic focal hotspots against dark ground',
    imagenPhrase: 'deep charcoal painted walls with a matte finish',
  },
  raw_concrete: {
    name: 'Raw Board-Form Concrete',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'diffuse micro-texture scatter; formwork grain casts fine shadow detail under raking light',
    imagenPhrase: 'raw exposed concrete walls with natural board-form texture and tie holes',
  },
  exposed_brick: {
    name: 'Exposed Brick',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'strong diffuse scatter with mortar joints casting shadow lines under directional light',
    imagenPhrase: 'exposed red brick walls with weathered lime mortar joints',
  },
  lime_plaster: {
    name: 'Hand-Applied Lime Plaster',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'undulating surface creates soft tonal variation; hand-worked texture catches directional light gently',
    imagenPhrase: 'hand-applied lime plaster walls with a smooth undulating texture and warm tonal variation',
  },
  wood_paneling_vertical: {
    name: 'Vertical Oak Strip Paneling',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'grain-directional reflectance; shadow gaps between strips create vertical rhythm',
    imagenPhrase: 'floor-to-ceiling vertical oak wood strip wall paneling',
  },
  wood_paneling_horizontal: {
    name: 'Horizontal Wide-Board Paneling',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'horizontal reveal gaps catch light and shadow; consistent warm wood diffuse reflectance',
    imagenPhrase: 'horizontal wide-board wood paneling with fine shadow reveal gaps',
  },
  stone_cladding: {
    name: 'Coursed Sandstone Cladding',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'irregular surface creates complex micro-shadow patterns; warm diffuse tone under neutral light',
    imagenPhrase: 'natural stone wall cladding in irregular coursed sandstone',
  },
  fluted_panel: {
    name: 'Fluted MDF Panel',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'vertical flutes cast repeating shadow grooves; diffuse surface with strong 3D relief under directional light',
    imagenPhrase: 'fluted MDF wall panels with deep vertical shadow grooves in a painted finish',
  },
  wallpaper_textured: {
    name: 'Textured Wallpaper',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'embossed pattern visible under raking light; largely diffuse with subtle relief shadow detail',
    imagenPhrase: 'textured wallpaper with a subtle embossed geometric pattern',
  },
  mirror_panel: {
    name: 'Full-Height Bevelled Mirror',
    roughness: 'smooth',
    metalness: 'low',
    lightInteraction: 'near-perfect specular reflectance; multiplies perceived space and reflects all scene elements',
    imagenPhrase: 'full-height bevelled mirror wall panels',
  },
  glass_partition: {
    name: 'Structural Glass Partition',
    roughness: 'smooth',
    metalness: 'low',
    lightInteraction: 'high transmittance with subtle surface reflectance; slim steel frame casts fine shadow lines',
    imagenPhrase: 'full-height structural glass partition wall with slim steel framing',
  },
};

// ─── Ceiling Materials ────────────────────────────────────────────────────────

const CEILING_PBR: Record<CeilingMaterial, PBRMaterialSpec> = {
  painted_white: {
    name: 'White Painted Ceiling',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'high-reflectance diffuse bounce distributes ambient fill evenly across the floor plane',
    imagenPhrase: 'flat painted white ceiling',
  },
  exposed_services: {
    name: 'Exposed Services Ceiling',
    roughness: 'very_high',
    metalness: 'medium',
    lightInteraction: 'dark painted surfaces absorb most light; metallic ductwork catches highlights as accent sparkle',
    imagenPhrase: 'exposed ceiling with black-painted ductwork, conduit, and structural steel',
  },
  exposed_timber_beams: {
    name: 'Exposed Timber Beams',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'warm diffuse wood reflectance with structural beam shadows creating strong horizontal rhythm',
    imagenPhrase: 'exposed heavy timber ceiling beams with white painted infill panels between',
  },
  coffered: {
    name: 'Coffered Plaster Ceiling',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'recessed panels and shadow-line moulding create strong three-dimensional light and shadow composition',
    imagenPhrase: 'coffered ceiling with deep recessed panels and shadow-line moulding',
  },
  acoustic_panel: {
    name: 'Suspended Acoustic Ceiling',
    roughness: 'very_high',
    metalness: 'low',
    lightInteraction: 'highly diffuse tile surfaces with visible grid casting regular shadow lines',
    imagenPhrase: 'acoustic ceiling tiles suspended on a visible aluminium grid',
  },
  stretch_ceiling: {
    name: 'Matte Stretch Ceiling',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'smooth seamless surface distributes light evenly; concealed perimeter track creates clean shadow line',
    imagenPhrase: 'seamless matte stretch ceiling with concealed perimeter track',
  },
  painted_dark: {
    name: 'Dark Painted Ceiling',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'light-absorbing dark surface recedes visually; focuses attention downward onto the retail floor',
    imagenPhrase: 'dark painted ceiling receding above the bright retail floor below',
  },
  vaulted_plaster: {
    name: 'Vaulted Plaster Ceiling',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'curved vault surface distributes light in a sweeping gradient; soft shadow transition at wall junction',
    imagenPhrase: 'gently vaulted plaster ceiling with a smooth curved transition to the walls',
  },
  black_grid: {
    name: 'Black Steel Grid Ceiling',
    roughness: 'medium',
    metalness: 'high',
    lightInteraction: 'open grid absorbs light with dark painted steel; reveals open plenum depth above',
    imagenPhrase: 'black steel grid ceiling system with an open plenum visible above',
  },
};

// ─── Counter Materials ────────────────────────────────────────────────────────

const COUNTER_PBR: Record<CounterMaterial, PBRMaterialSpec> = {
  marble_white: {
    name: 'White Marble Counter',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'polished honed surface catches directional highlights; waterfall edge creates continuous reflective plane',
    imagenPhrase: 'white marble service counter with a waterfall edge and subtly veined surface',
  },
  marble_grey: {
    name: 'Grey Veined Marble Counter',
    roughness: 'low',
    metalness: 'none',
    lightInteraction: 'semi-gloss honed reflectance; grey veining creates contrast under neutral light',
    imagenPhrase: 'grey veined marble counter with a polished honed finish',
  },
  terrazzo: {
    name: 'Terrazzo Counter',
    roughness: 'low',
    metalness: 'medium',
    lightInteraction: 'polished aggregate matrix with brass edge banding creating metallic accent highlight',
    imagenPhrase: 'terrazzo counter with brass edge banding and a smooth polished surface',
  },
  solid_oak: {
    name: 'Solid Oak Counter',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'oiled wood diffuse reflectance; grain pattern adds warmth and tactile visual quality',
    imagenPhrase: 'solid oak timber service counter with a hand-oiled natural finish',
  },
  solid_walnut: {
    name: 'Solid Walnut Counter',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'oiled dark-toned diffuse reflectance; rich grain catches warm accent light',
    imagenPhrase: 'solid walnut timber counter with an oiled dark-toned finish',
  },
  polished_concrete: {
    name: 'Cast Polished Concrete Counter',
    roughness: 'low',
    metalness: 'none',
    lightInteraction: 'semi-specular monolithic surface; slight aggregate variation visible under raking light',
    imagenPhrase: 'cast polished concrete counter with a smooth monolithic surface',
  },
  glass_with_led: {
    name: 'LED-Illuminated Glass Display Counter',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'clear glass transmits internal LED glow; product interior illuminated from below creating theatrical display',
    imagenPhrase: 'glass display counter with internal LED strip illumination showcasing product within',
  },
  brushed_steel: {
    name: 'Brushed Stainless Steel Counter',
    roughness: 'medium',
    metalness: 'high',
    lightInteraction: 'anisotropic brushed metallic reflectance; directional highlights streak across the surface',
    imagenPhrase: 'brushed stainless steel commercial counter surface',
  },
  painted_mdf: {
    name: 'Painted MDF Counter',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'matte diffuse surface absorbs ambient light evenly; crisp machined edges create shadow definition',
    imagenPhrase: 'smooth painted MDF counter with crisp edges in a custom brand colour',
  },
  stone_granite: {
    name: 'Black Polished Granite Counter',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'high specular reflectance; fine mineral crystal detail sparkles under accent spot lighting',
    imagenPhrase: 'black polished granite counter surface with fine mineral detail',
  },
};

// ─── Shelving Materials ───────────────────────────────────────────────────────

const SHELVING_PBR: Record<ShelvingMaterial, PBRMaterialSpec> = {
  natural_oak: {
    name: 'Natural Oak Floating Shelves',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'warm wood diffuse; exposed steel brackets create metallic accent highlights',
    imagenPhrase: 'floating natural oak wood shelves with visible grain and exposed steel brackets',
  },
  walnut_veneer: {
    name: 'Walnut Veneer Shelving',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'dark veneer absorbs most light; integrated toe-kick detail creates grounding shadow line',
    imagenPhrase: 'dark walnut veneer shelving units with integrated toe-kick detail',
  },
  painted_white_mdf: {
    name: 'White MDF Floating Shelves',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'clean matte white diffuse; concealed fixings create minimal shadow profile',
    imagenPhrase: 'painted white MDF floating shelves with concealed fixings',
  },
  powder_coated_steel: {
    name: 'Powder-Coated Steel Shelving',
    roughness: 'high',
    metalness: 'medium',
    lightInteraction: 'matte industrial finish with adjustable uprights creating structural grid pattern',
    imagenPhrase: 'powder-coated steel industrial shelving system with adjustable uprights',
  },
  raw_steel: {
    name: 'Raw Steel Tube Shelving',
    roughness: 'high',
    metalness: 'high',
    lightInteraction: 'uncoated steel oxidation creates warm amber tones; reclaimed plank diffuse adds contrast',
    imagenPhrase: 'raw steel tube and reclaimed plank open shelving',
  },
  glass_shelving: {
    name: 'Clear Glass Shelves',
    roughness: 'smooth',
    metalness: 'low',
    lightInteraction: 'high transmittance; polished chrome standoff brackets create jewel-like accent highlights',
    imagenPhrase: 'clear glass shelves on polished chrome standoff brackets',
  },
  acrylic: {
    name: 'Clear Acrylic Shelving',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'near-invisible; products appear to float; edge illumination creates fine halo glow',
    imagenPhrase: 'clear acrylic display shelving with a clean invisible aesthetic',
  },
  marble_slab: {
    name: 'Marble Slab Shelving',
    roughness: 'low',
    metalness: 'medium',
    lightInteraction: 'polished stone specular; brushed steel wall brackets add metallic accent detail',
    imagenPhrase: 'slab marble shelving supported on brushed steel wall brackets',
  },
  reclaimed_wood: {
    name: 'Reclaimed Solid Wood Shelving',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'aged patina and nail holes create complex micro-shadow detail under directional light',
    imagenPhrase: 'reclaimed solid wood plank shelving with visible nail holes and aged patina',
  },
};

// ─── Feature Wall Materials ───────────────────────────────────────────────────

const FEATURE_WALL_PBR: Record<FeatureWallMaterial, PBRMaterialSpec> = {
  exposed_brick: {
    name: 'Exposed Distressed Brick Feature Wall',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'deep mortar shadow relief; directional light creates complex textural depth across the surface',
    imagenPhrase: 'feature wall of exposed distressed brick with raw mortar and textural depth',
  },
  stone_mosaic: {
    name: 'Hand-Laid Stone Mosaic Feature Wall',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'organic mosaic pattern creates varied facet angles; each tile fragment catches light differently',
    imagenPhrase: 'decorative hand-laid stone mosaic feature wall in an organic pattern',
  },
  living_plant_wall: {
    name: 'Vertical Living Plant Wall',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'subsurface leaf translucency glows under backlighting; dense foliage creates layered depth',
    imagenPhrase: 'lush vertical living plant wall with dense foliage and integrated drip irrigation',
  },
  textured_plaster: {
    name: 'Sculptural Textured Plaster Feature Wall',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'dimensional hand-applied relief creates strong raking light shadow patterns',
    imagenPhrase: 'sculptural textured plaster feature wall with dimensional hand-applied relief pattern',
  },
  wood_slat_vertical: {
    name: 'Vertical Wood Slat Feature Wall',
    roughness: 'medium',
    metalness: 'none',
    lightInteraction: 'deep shadow reveals between each slat create strong vertical rhythm under directional light',
    imagenPhrase: 'vertical wood slat feature wall with deep shadow reveals between each strip',
  },
  metal_mesh: {
    name: 'Perforated Corten Steel Mesh Panel',
    roughness: 'high',
    metalness: 'high',
    lightInteraction: 'aged amber metallic patina; perforations allow depth layer behind the surface plane',
    imagenPhrase: 'perforated corten steel mesh feature wall panel with aged amber patina',
  },
  geometric_tile: {
    name: 'Handmade Geometric Terracotta Tile',
    roughness: 'very_high',
    metalness: 'none',
    lightInteraction: 'earthy diffuse tones with slight glaze variation; grout grid casts fine shadow lines',
    imagenPhrase: 'handmade geometric terracotta tile feature wall in earthy tones',
  },
  backlit_onyx: {
    name: 'Backlit Translucent Onyx Panel',
    roughness: 'smooth',
    metalness: 'none',
    lightInteraction: 'internal backlighting transmits through stone creating warm amber glow through natural veining',
    imagenPhrase: 'translucent onyx stone panel feature wall backlit to glow with amber warmth',
  },
  concrete_panel: {
    name: 'Smooth Off-Form Concrete Panel',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'uniform brushed grey diffuse; minimal texture catches light only at glancing angles',
    imagenPhrase: 'smooth off-form concrete panel feature wall with a brushed grey finish',
  },
  wallpaper_mural: {
    name: 'Full-Wall Bespoke Illustrated Mural',
    roughness: 'high',
    metalness: 'none',
    lightInteraction: 'flat illustrated surface; even diffuse reflectance ensures artwork is clearly readable across the wall',
    imagenPhrase: 'full-wall bespoke illustrated mural on premium wallpaper',
  },
};

// ─── Public Resolver Functions ────────────────────────────────────────────────

export function resolveFloorMaterial(material: FloorMaterial): PBRMaterialSpec {
  return FLOOR_PBR[material];
}

export function resolveWallMaterial(material: WallMaterial): PBRMaterialSpec {
  return WALL_PBR[material];
}

export function resolveCeilingMaterial(material: CeilingMaterial): PBRMaterialSpec {
  return CEILING_PBR[material];
}

export function resolveCounterMaterial(material: CounterMaterial): PBRMaterialSpec {
  return COUNTER_PBR[material];
}

export function resolveShelvingMaterial(material: ShelvingMaterial): PBRMaterialSpec {
  return SHELVING_PBR[material];
}

export function resolveFeatureWallMaterial(material: FeatureWallMaterial): PBRMaterialSpec {
  return FEATURE_WALL_PBR[material];
}
