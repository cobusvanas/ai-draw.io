import type {
  FloorMaterial,
  WallMaterial,
  CeilingMaterial,
  CounterMaterial,
  ShelvingMaterial,
  FeatureWallMaterial,
} from '../../../services/profileService';

export const FLOOR_OPTIONS: { value: FloorMaterial; label: string }[] = [
  { value: 'polished_concrete',   label: 'Polished Concrete' },
  { value: 'hardwood_oak',        label: 'Hardwood Oak' },
  { value: 'hardwood_walnut',     label: 'Hardwood Walnut' },
  { value: 'marble_white',        label: 'White Marble' },
  { value: 'marble_black',        label: 'Black Marble' },
  { value: 'terrazzo',            label: 'Terrazzo' },
  { value: 'ceramic_tile',        label: 'Ceramic Tile' },
  { value: 'herringbone_parquet', label: 'Herringbone Parquet' },
  { value: 'resin_epoxy',         label: 'Resin Epoxy' },
  { value: 'stone_slate',         label: 'Stone Slate' },
  { value: 'vinyl_plank',         label: 'Vinyl Plank' },
];

export const WALL_OPTIONS: { value: WallMaterial; label: string }[] = [
  { value: 'painted_white',              label: 'Painted White' },
  { value: 'painted_warm_grey',          label: 'Warm Grey Paint' },
  { value: 'painted_charcoal',           label: 'Charcoal Paint' },
  { value: 'raw_concrete',               label: 'Raw Concrete' },
  { value: 'exposed_brick',              label: 'Exposed Brick' },
  { value: 'lime_plaster',               label: 'Lime Plaster' },
  { value: 'wood_paneling_vertical',     label: 'Vertical Wood Paneling' },
  { value: 'wood_paneling_horizontal',   label: 'Horizontal Wood Paneling' },
  { value: 'stone_cladding',             label: 'Stone Cladding' },
  { value: 'fluted_panel',               label: 'Fluted Panel' },
  { value: 'wallpaper_textured',         label: 'Textured Wallpaper' },
  { value: 'mirror_panel',               label: 'Mirror Panel' },
  { value: 'glass_partition',            label: 'Glass Partition' },
];

export const CEILING_OPTIONS: { value: CeilingMaterial; label: string }[] = [
  { value: 'painted_white',         label: 'Painted White' },
  { value: 'exposed_services',      label: 'Exposed Services' },
  { value: 'exposed_timber_beams',  label: 'Timber Beams' },
  { value: 'coffered',              label: 'Coffered' },
  { value: 'acoustic_panel',        label: 'Acoustic Panel' },
  { value: 'stretch_ceiling',       label: 'Stretch Ceiling' },
  { value: 'painted_dark',          label: 'Painted Dark' },
  { value: 'vaulted_plaster',       label: 'Vaulted Plaster' },
  { value: 'black_grid',            label: 'Black Grid' },
];

export const COUNTER_OPTIONS: { value: CounterMaterial; label: string }[] = [
  { value: 'marble_white',       label: 'White Marble' },
  { value: 'marble_grey',        label: 'Grey Marble' },
  { value: 'terrazzo',           label: 'Terrazzo' },
  { value: 'solid_oak',          label: 'Solid Oak' },
  { value: 'solid_walnut',       label: 'Solid Walnut' },
  { value: 'polished_concrete',  label: 'Polished Concrete' },
  { value: 'glass_with_led',     label: 'Glass with LED' },
  { value: 'brushed_steel',      label: 'Brushed Steel' },
  { value: 'painted_mdf',        label: 'Painted MDF' },
  { value: 'stone_granite',      label: 'Stone Granite' },
];

export const SHELVING_OPTIONS: { value: ShelvingMaterial; label: string }[] = [
  { value: 'natural_oak',          label: 'Natural Oak' },
  { value: 'walnut_veneer',        label: 'Walnut Veneer' },
  { value: 'painted_white_mdf',    label: 'Painted White MDF' },
  { value: 'powder_coated_steel',  label: 'Powder Coated Steel' },
  { value: 'raw_steel',            label: 'Raw Steel' },
  { value: 'glass_shelving',       label: 'Glass Shelving' },
  { value: 'acrylic',              label: 'Acrylic' },
  { value: 'marble_slab',          label: 'Marble Slab' },
  { value: 'reclaimed_wood',       label: 'Reclaimed Wood' },
];

export const FEATURE_WALL_OPTIONS: { value: FeatureWallMaterial; label: string }[] = [
  { value: 'exposed_brick',        label: 'Exposed Brick' },
  { value: 'stone_mosaic',         label: 'Stone Mosaic' },
  { value: 'living_plant_wall',    label: 'Living Plant Wall' },
  { value: 'textured_plaster',     label: 'Textured Plaster' },
  { value: 'wood_slat_vertical',   label: 'Vertical Wood Slats' },
  { value: 'metal_mesh',           label: 'Metal Mesh' },
  { value: 'geometric_tile',       label: 'Geometric Tile' },
  { value: 'backlit_onyx',         label: 'Backlit Onyx' },
  { value: 'concrete_panel',       label: 'Concrete Panel' },
  { value: 'wallpaper_mural',      label: 'Wallpaper Mural' },
];
