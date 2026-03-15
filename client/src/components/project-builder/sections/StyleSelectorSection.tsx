import type { RenderTemplateFields, DesignStyle } from '../../../services/profileService';
import { StyleCard } from '../cards/StyleCard';

const DESIGN_STYLES: DesignStyle[] = [
  'minimalist', 'industrial', 'luxury_boutique',
  'scandinavian', 'contemporary_retail', 'japandi',
  'art_deco', 'biophilic', 'maximalist',
];

interface StyleSelectorSectionProps {
  fields: Partial<RenderTemplateFields>;
  onChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function StyleSelectorSection({ fields, onChange }: StyleSelectorSectionProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {DESIGN_STYLES.map((style) => (
          <StyleCard
            key={style}
            style={style}
            selected={fields.designStyle === style}
            onClick={() => onChange({ designStyle: style })}
          />
        ))}
      </div>

      {/* Optional: color scheme + reference */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">
            Colour Scheme
            <span className="ml-1 text-gray-600 font-normal">optional</span>
          </label>
          <input
            type="text"
            value={fields.colorScheme || ''}
            onChange={(e) => onChange({ colorScheme: e.target.value || undefined })}
            placeholder="e.g. warm earth tones, brass"
            className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">
            Reference
            <span className="ml-1 text-gray-600 font-normal">optional</span>
          </label>
          <input
            type="text"
            value={fields.architecturalReference || ''}
            onChange={(e) => onChange({ architecturalReference: e.target.value || undefined })}
            placeholder="e.g. Aesop store, Muji aesthetic"
            className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>
    </div>
  );
}
