import type { RenderTemplateFields, LightingPreset } from '../../../services/profileService';
import { LightingPresetCard } from '../cards/LightingPresetCard';

const LIGHTING_PRESETS: LightingPreset[] = [
  'warm_retail', 'neutral_commercial', 'luxury_spotlight',
  'natural_daylight', 'evening_ambient', 'gallery_white',
];

interface LightingPresetSectionProps {
  fields: Partial<RenderTemplateFields>;
  onChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function LightingPresetSection({ fields, onChange }: LightingPresetSectionProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {LIGHTING_PRESETS.map((preset) => (
          <LightingPresetCard
            key={preset}
            preset={preset}
            selected={fields.lightingPreset === preset}
            onClick={() => onChange({ lightingPreset: preset })}
          />
        ))}
      </div>

      {/* Lighting notes */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">
          Lighting Notes
          <span className="ml-1 text-gray-600 font-normal">optional</span>
        </label>
        <input
          type="text"
          value={fields.lightingNotes || ''}
          onChange={(e) => onChange({ lightingNotes: e.target.value || undefined })}
          placeholder="e.g. pendant over counter, concealed LED strips"
          className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>
    </div>
  );
}
