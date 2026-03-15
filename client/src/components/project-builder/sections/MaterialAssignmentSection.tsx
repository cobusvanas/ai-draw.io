import type { RenderTemplateFields } from '../../../services/profileService';
import type { SurfaceKey } from '../hooks/useProjectBuilder';
import { SurfaceTile } from '../materials/SurfaceTile';
import { MaterialDropdown } from '../materials/MaterialDropdown';
import {
  FLOOR_OPTIONS, WALL_OPTIONS, CEILING_OPTIONS,
  COUNTER_OPTIONS, SHELVING_OPTIONS, FEATURE_WALL_OPTIONS,
} from '../materials/materialData';

const SURFACES: { key: SurfaceKey; label: string }[] = [
  { key: 'floor',       label: 'Floor Material' },
  { key: 'wall',        label: 'Wall Material' },
  { key: 'ceiling',     label: 'Ceiling Material' },
  { key: 'counter',     label: 'Counter Material' },
  { key: 'shelving',    label: 'Shelving Material' },
  { key: 'featureWall', label: 'Feature Wall Material' },
];

interface MaterialAssignmentSectionProps {
  fields: Partial<RenderTemplateFields>;
  activeSurface: SurfaceKey | null;
  onActiveSurfaceChange: (key: SurfaceKey | null) => void;
  onChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function MaterialAssignmentSection({
  fields,
  activeSurface,
  onActiveSurfaceChange,
  onChange,
}: MaterialAssignmentSectionProps) {
  const handleTileClick = (key: SurfaceKey) => {
    onActiveSurfaceChange(activeSurface === key ? null : key);
  };

  const getMaterialValue = (key: SurfaceKey) => {
    switch (key) {
      case 'floor':       return fields.floorMaterial;
      case 'wall':        return fields.wallMaterial;
      case 'ceiling':     return fields.ceilingMaterial;
      case 'counter':     return fields.counterMaterial;
      case 'shelving':    return fields.shelvingMaterial;
      case 'featureWall': return fields.featureWallMaterial;
    }
  };

  const handleMaterialChange = (key: SurfaceKey, value: string | undefined) => {
    switch (key) {
      case 'floor':       onChange({ floorMaterial: value as RenderTemplateFields['floorMaterial'] }); break;
      case 'wall':        onChange({ wallMaterial: value as RenderTemplateFields['wallMaterial'] }); break;
      case 'ceiling':     onChange({ ceilingMaterial: value as RenderTemplateFields['ceilingMaterial'] }); break;
      case 'counter':     onChange({ counterMaterial: value as RenderTemplateFields['counterMaterial'] }); break;
      case 'shelving':    onChange({ shelvingMaterial: value as RenderTemplateFields['shelvingMaterial'] }); break;
      case 'featureWall': onChange({ featureWallMaterial: value as RenderTemplateFields['featureWallMaterial'] }); break;
    }
  };

  const getOptions = (key: SurfaceKey) => {
    switch (key) {
      case 'floor':       return FLOOR_OPTIONS;
      case 'wall':        return WALL_OPTIONS;
      case 'ceiling':     return CEILING_OPTIONS;
      case 'counter':     return COUNTER_OPTIONS;
      case 'shelving':    return SHELVING_OPTIONS;
      case 'featureWall': return FEATURE_WALL_OPTIONS;
    }
  };

  return (
    <div className="space-y-4">
      {/* Surface tiles row */}
      <div className="flex gap-2">
        {SURFACES.map(({ key }) => (
          <SurfaceTile
            key={key}
            surfaceKey={key}
            currentMaterial={getMaterialValue(key)}
            isActive={activeSurface === key}
            onClick={() => handleTileClick(key)}
          />
        ))}
      </div>

      {/* Active surface material picker */}
      {activeSurface && (
        <div className="border border-indigo-800/40 rounded-xl p-4 bg-indigo-950/10 space-y-3">
          <MaterialDropdown
            label={SURFACES.find((s) => s.key === activeSurface)!.label}
            value={getMaterialValue(activeSurface)}
            options={getOptions(activeSurface) as { value: string; label: string }[]}
            onSelect={(v) => handleMaterialChange(activeSurface, v)}
          />
        </div>
      )}

      {/* Decorative materials free text */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">
          Decorative Materials
          <span className="ml-1 text-gray-600 font-normal">optional</span>
        </label>
        <input
          type="text"
          value={fields.decorativeMaterials || ''}
          onChange={(e) => onChange({ decorativeMaterials: e.target.value || undefined })}
          placeholder="e.g. brass fixtures, rattan baskets, velvet cushions"
          className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>
    </div>
  );
}
