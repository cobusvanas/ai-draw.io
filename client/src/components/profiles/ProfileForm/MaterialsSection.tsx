import type {
  RenderTemplateFields,
  FloorMaterial, WallMaterial, CeilingMaterial,
  CounterMaterial, ShelvingMaterial, FeatureWallMaterial,
} from '../../../services/profileService';

const FLOOR_OPTIONS: { value: FloorMaterial; label: string }[] = [
  { value: 'polished_concrete',   label: 'Polished Concrete' },
  { value: 'hardwood_oak',        label: 'Oak Hardwood' },
  { value: 'hardwood_walnut',     label: 'Walnut Hardwood' },
  { value: 'marble_white',        label: 'White Marble' },
  { value: 'marble_black',        label: 'Black Marble' },
  { value: 'terrazzo',            label: 'Terrazzo' },
  { value: 'ceramic_tile',        label: 'Ceramic Tile' },
  { value: 'herringbone_parquet', label: 'Herringbone Parquet' },
  { value: 'resin_epoxy',         label: 'Epoxy Resin' },
  { value: 'stone_slate',         label: 'Stone Slate' },
  { value: 'vinyl_plank',         label: 'Vinyl Plank' },
];

const WALL_OPTIONS: { value: WallMaterial; label: string }[] = [
  { value: 'painted_white',             label: 'White Paint' },
  { value: 'painted_warm_grey',         label: 'Warm Grey Paint' },
  { value: 'painted_charcoal',          label: 'Charcoal Paint' },
  { value: 'raw_concrete',              label: 'Raw Concrete' },
  { value: 'exposed_brick',             label: 'Exposed Brick' },
  { value: 'lime_plaster',              label: 'Lime Plaster' },
  { value: 'wood_paneling_vertical',    label: 'Vertical Wood Panel' },
  { value: 'wood_paneling_horizontal',  label: 'Horizontal Wood Panel' },
  { value: 'stone_cladding',            label: 'Stone Cladding' },
  { value: 'fluted_panel',              label: 'Fluted Panel' },
  { value: 'wallpaper_textured',        label: 'Textured Wallpaper' },
  { value: 'mirror_panel',              label: 'Mirror Panel' },
  { value: 'glass_partition',           label: 'Glass Partition' },
];

const CEILING_OPTIONS: { value: CeilingMaterial; label: string }[] = [
  { value: 'painted_white',         label: 'White Paint' },
  { value: 'exposed_services',      label: 'Exposed Services' },
  { value: 'exposed_timber_beams',  label: 'Timber Beams' },
  { value: 'coffered',              label: 'Coffered' },
  { value: 'acoustic_panel',        label: 'Acoustic Panel' },
  { value: 'stretch_ceiling',       label: 'Stretch Ceiling' },
  { value: 'painted_dark',          label: 'Dark Paint' },
  { value: 'vaulted_plaster',       label: 'Vaulted Plaster' },
  { value: 'black_grid',            label: 'Black Grid System' },
];

const COUNTER_OPTIONS: { value: CounterMaterial; label: string }[] = [
  { value: 'marble_white',      label: 'White Marble' },
  { value: 'marble_grey',       label: 'Grey Marble' },
  { value: 'terrazzo',          label: 'Terrazzo' },
  { value: 'solid_oak',         label: 'Solid Oak' },
  { value: 'solid_walnut',      label: 'Solid Walnut' },
  { value: 'polished_concrete', label: 'Polished Concrete' },
  { value: 'glass_with_led',    label: 'Glass + LED' },
  { value: 'brushed_steel',     label: 'Brushed Steel' },
  { value: 'painted_mdf',       label: 'Painted MDF' },
  { value: 'stone_granite',     label: 'Black Granite' },
];

const SHELVING_OPTIONS: { value: ShelvingMaterial; label: string }[] = [
  { value: 'natural_oak',         label: 'Natural Oak' },
  { value: 'walnut_veneer',       label: 'Walnut Veneer' },
  { value: 'painted_white_mdf',   label: 'White MDF' },
  { value: 'powder_coated_steel', label: 'Powder-coated Steel' },
  { value: 'raw_steel',           label: 'Raw Steel' },
  { value: 'glass_shelving',      label: 'Glass' },
  { value: 'acrylic',             label: 'Acrylic' },
  { value: 'marble_slab',         label: 'Marble Slab' },
  { value: 'reclaimed_wood',      label: 'Reclaimed Wood' },
];

const FEATURE_WALL_OPTIONS: { value: FeatureWallMaterial; label: string }[] = [
  { value: 'exposed_brick',     label: 'Exposed Brick' },
  { value: 'stone_mosaic',      label: 'Stone Mosaic' },
  { value: 'living_plant_wall', label: 'Living Plant Wall' },
  { value: 'textured_plaster',  label: 'Textured Plaster' },
  { value: 'wood_slat_vertical',label: 'Vertical Wood Slat' },
  { value: 'metal_mesh',        label: 'Metal Mesh' },
  { value: 'geometric_tile',    label: 'Geometric Tile' },
  { value: 'backlit_onyx',      label: 'Backlit Onyx' },
  { value: 'concrete_panel',    label: 'Concrete Panel' },
  { value: 'wallpaper_mural',   label: 'Mural Wallpaper' },
];

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (u: Partial<RenderTemplateFields>) => void;
}

function SelectRow<T extends string>({
  label,
  value,
  options,
  onClear,
  onSelect,
}: {
  label: string;
  value?: T;
  options: { value: T; label: string }[];
  onClear: () => void;
  onSelect: (v: T) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs text-gray-400">{label}</label>
        {value && (
          <button type="button" onClick={onClear} className="text-xs text-gray-600 hover:text-gray-400">
            Clear
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onSelect(o.value)}
            className={`px-2.5 py-1 text-xs rounded-full border transition-all whitespace-nowrap ${
              value === o.value
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MaterialsSection({ fields, onChange }: Props) {
  return (
    <div className="space-y-5">
      <SelectRow
        label="Floor Material"
        value={fields.floorMaterial}
        options={FLOOR_OPTIONS}
        onClear={() => onChange({ floorMaterial: undefined })}
        onSelect={(v) => onChange({ floorMaterial: v })}
      />
      <SelectRow
        label="Wall Material"
        value={fields.wallMaterial}
        options={WALL_OPTIONS}
        onClear={() => onChange({ wallMaterial: undefined })}
        onSelect={(v) => onChange({ wallMaterial: v })}
      />
      <SelectRow
        label="Ceiling Treatment"
        value={fields.ceilingMaterial}
        options={CEILING_OPTIONS}
        onClear={() => onChange({ ceilingMaterial: undefined })}
        onSelect={(v) => onChange({ ceilingMaterial: v })}
      />
      <SelectRow
        label="Counter / Bar Material"
        value={fields.counterMaterial}
        options={COUNTER_OPTIONS}
        onClear={() => onChange({ counterMaterial: undefined })}
        onSelect={(v) => onChange({ counterMaterial: v })}
      />
      <SelectRow
        label="Shelving / Display System"
        value={fields.shelvingMaterial}
        options={SHELVING_OPTIONS}
        onClear={() => onChange({ shelvingMaterial: undefined })}
        onSelect={(v) => onChange({ shelvingMaterial: v })}
      />
      <SelectRow
        label="Feature Wall"
        value={fields.featureWallMaterial}
        options={FEATURE_WALL_OPTIONS}
        onClear={() => onChange({ featureWallMaterial: undefined })}
        onSelect={(v) => onChange({ featureWallMaterial: v })}
      />
      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Decorative Materials & Accents</label>
        <input
          type="text"
          value={fields.decorativeMaterials ?? ''}
          onChange={(e) => onChange({ decorativeMaterials: e.target.value })}
          placeholder="e.g. brushed brass fixtures, aged leather seating, ceramic vessels"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
        />
      </div>
    </div>
  );
}
