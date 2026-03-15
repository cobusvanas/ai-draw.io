import type { RenderTemplateFields, LightingPreset } from '../../../services/profileService';

const LIGHTING_OPTIONS: { value: LightingPreset; label: string; description: string }[] = [
  {
    value: 'warm_retail',
    label: 'Warm Retail',
    description: '3000–3500K · Inviting amber glow · Comfortable shadow gradients',
  },
  {
    value: 'neutral_commercial',
    label: 'Neutral Commercial',
    description: '4000K · Even balanced illumination · Clean professional light',
  },
  {
    value: 'luxury_spotlight',
    label: 'Luxury Spotlight',
    description: 'Dramatic accent spots · Dark ambient · High contrast focal points',
  },
  {
    value: 'natural_daylight',
    label: 'Natural Daylight',
    description: '5500K · Storefront glazing dominant · Crisp architectural shadows',
  },
  {
    value: 'evening_ambient',
    label: 'Evening Ambient',
    description: '2700K · Low warm light · Intimate pools · Atmospheric dusk',
  },
  {
    value: 'gallery_white',
    label: 'Gallery White',
    description: '4500K · Even white wash · Shadow-free · Museum quality',
  },
];

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (u: Partial<RenderTemplateFields>) => void;
}

export function LightingSection({ fields, onChange }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-gray-400 mb-2">
          Lighting Preset <span className="text-red-400">*</span>
        </label>
        <div className="grid grid-cols-1 gap-2">
          {LIGHTING_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => onChange({ lightingPreset: o.value })}
              className={`text-left px-3 py-2.5 rounded-lg border transition-all ${
                fields.lightingPreset === o.value
                  ? 'bg-indigo-900/40 border-indigo-500 text-white'
                  : 'bg-gray-800/40 border-gray-700 text-gray-300 hover:border-gray-600'
              }`}
            >
              <div className="text-sm font-medium">{o.label}</div>
              <div className="text-xs text-gray-500 mt-0.5">{o.description}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Lighting Notes</label>
        <input
          type="text"
          value={fields.lightingNotes ?? ''}
          onChange={(e) => onChange({ lightingNotes: e.target.value })}
          placeholder="e.g. add a neon sign behind the counter, pendant lighting over the bar"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
        />
      </div>
    </div>
  );
}
