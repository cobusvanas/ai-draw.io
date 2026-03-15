import type { LightingPreset } from '../../../services/profileService';

const SWATCH_GRADIENTS: Record<LightingPreset, string> = {
  warm_retail:         'linear-gradient(to right, #b45309, #d97706, #fbbf24)',
  neutral_commercial:  'linear-gradient(to right, #6b7280, #9ca3af, #e5e7eb)',
  luxury_spotlight:    'linear-gradient(to right, #1e1b4b, #4c1d95, #f9fafb)',
  natural_daylight:    'linear-gradient(to right, #7dd3fc, #bae6fd, #f0f9ff)',
  evening_ambient:     'linear-gradient(to right, #7c2d12, #b45309, #fde68a)',
  gallery_white:       'linear-gradient(to right, #d1d5db, #f3f4f6, #ffffff)',
};

const PRESET_META: Record<LightingPreset, { label: string; description: string }> = {
  warm_retail:         { label: 'Warm Retail',         description: '3000–3500K · Inviting amber' },
  neutral_commercial:  { label: 'Neutral Commercial',  description: '4000K · Clean, professional' },
  luxury_spotlight:    { label: 'Luxury Spotlight',    description: 'Dramatic accent lighting' },
  natural_daylight:    { label: 'Natural Daylight',    description: '5500K · Crisp, airy' },
  evening_ambient:     { label: 'Evening Ambient',     description: '2700K · Intimate warmth' },
  gallery_white:       { label: 'Gallery White',       description: '4500K · Museum quality' },
};

interface LightingPresetCardProps {
  preset: LightingPreset;
  selected: boolean;
  onClick: () => void;
}

export function LightingPresetCard({ preset, selected, onClick }: LightingPresetCardProps) {
  const { label, description } = PRESET_META[preset];
  const gradient = SWATCH_GRADIENTS[preset];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
        selected
          ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-950/20'
          : 'border-gray-800 hover:border-gray-600 bg-gray-900/40'
      }`}
    >
      {/* Swatch bar */}
      <div
        className="h-1.5 w-full"
        style={{ background: gradient }}
      />
      <div className="px-3 py-3">
        <div className={`text-xs font-semibold ${selected ? 'text-indigo-200' : 'text-gray-200'}`}>
          {label}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">{description}</div>
      </div>
    </button>
  );
}
