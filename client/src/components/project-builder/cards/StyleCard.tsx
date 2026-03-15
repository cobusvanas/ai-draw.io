import type { DesignStyle } from '../../../services/profileService';

const STYLE_META: Record<DesignStyle, {
  label: string;
  description: string;
  keywords: string[];
  accentClass: string;
}> = {
  minimalist:          { label: 'Minimalist',          description: 'Clean forms, negative space', keywords: ['Clean', 'Airy', 'Pure'],       accentClass: 'border-t-gray-400' },
  industrial:          { label: 'Industrial',          description: 'Exposed structures, raw material', keywords: ['Raw', 'Bold', 'Urban'],   accentClass: 'border-t-orange-700' },
  luxury_boutique:     { label: 'Luxury Boutique',     description: 'Premium finishes, rich texture', keywords: ['Opulent', 'Gold', 'Rich'],  accentClass: 'border-t-yellow-400' },
  scandinavian:        { label: 'Scandinavian',        description: 'Warm minimalism, natural materials', keywords: ['Cosy', 'Wood', 'Light'], accentClass: 'border-t-blue-300' },
  contemporary_retail: { label: 'Contemporary',        description: 'Modern commercial aesthetic',   keywords: ['Current', 'Sleek', 'Urban'],  accentClass: 'border-t-indigo-400' },
  japandi:             { label: 'Japandi',             description: 'Wabi-sabi meets Scandinavian',  keywords: ['Zen', 'Earthy', 'Still'],    accentClass: 'border-t-stone-400' },
  art_deco:            { label: 'Art Deco',            description: 'Geometric glamour, bold patterns', keywords: ['Bold', 'Gilded', '1920s'], accentClass: 'border-t-amber-400' },
  biophilic:           { label: 'Biophilic',           description: 'Nature-integrated, living walls', keywords: ['Green', 'Living', 'Calm'],  accentClass: 'border-t-green-500' },
  maximalist:          { label: 'Maximalist',          description: 'Rich layering, bold expression', keywords: ['Layered', 'Vibrant', 'Full'], accentClass: 'border-t-pink-500' },
};

interface StyleCardProps {
  style: DesignStyle;
  selected: boolean;
  onClick: () => void;
}

export function StyleCard({ style, selected, onClick }: StyleCardProps) {
  const { label, description, keywords, accentClass } = STYLE_META[style];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-xl border border-t-4 overflow-hidden transition-all cursor-pointer ${accentClass} ${
        selected
          ? 'border-indigo-500 ring-2 ring-inset ring-indigo-500/30 bg-indigo-950/20'
          : 'border-gray-800 hover:border-gray-600 bg-gray-900/40'
      }`}
    >
      <div className="px-3 py-3">
        <div className={`text-xs font-semibold ${selected ? 'text-indigo-200' : 'text-gray-200'}`}>
          {label}
        </div>
        <div className="text-xs text-gray-500 mt-0.5 mb-2 leading-relaxed">{description}</div>
        <div className="flex flex-wrap gap-1">
          {keywords.map((kw) => (
            <span
              key={kw}
              className="px-1.5 py-0.5 text-xs rounded bg-gray-800/80 text-gray-600"
            >
              {kw}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}
