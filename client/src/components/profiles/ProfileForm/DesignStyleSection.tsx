import type { RenderTemplateFields, DesignStyle } from '../../../services/profileService';

const DESIGN_STYLE_OPTIONS: { value: DesignStyle; label: string; description: string }[] = [
  { value: 'minimalist',          label: 'Minimalist',          description: 'Clean lines · Restrained palette · Negative space' },
  { value: 'industrial',          label: 'Industrial',          description: 'Raw materials · Exposed structure · Urban warehouse' },
  { value: 'luxury_boutique',     label: 'Luxury Boutique',     description: 'Premium finishes · Bespoke millwork · Exclusive feel' },
  { value: 'scandinavian',        label: 'Scandinavian',        description: 'Natural light · Organic materials · Functional simplicity' },
  { value: 'contemporary_retail', label: 'Contemporary Retail', description: 'Clean commercial · Efficient display · Modern presentation' },
  { value: 'japandi',             label: 'Japandi',             description: 'Japanese minimalism + Scandinavian warmth · Wabi-sabi' },
  { value: 'art_deco',            label: 'Art Deco',            description: 'Geometric symmetry · Metallic accents · Glamorous detailing' },
  { value: 'biophilic',           label: 'Biophilic',           description: 'Living plants · Natural stone · Organic forms · Nature connection' },
  { value: 'maximalist',          label: 'Maximalist',          description: 'Bold colours · Layered patterns · Eclectic · Exuberant energy' },
];

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (u: Partial<RenderTemplateFields>) => void;
}

export function DesignStyleSection({ fields, onChange }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-gray-400 mb-2">
          Design Style <span className="text-red-400">*</span>
        </label>
        <div className="grid grid-cols-1 gap-2">
          {DESIGN_STYLE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => onChange({ designStyle: o.value })}
              className={`text-left px-3 py-2.5 rounded-lg border transition-all ${
                fields.designStyle === o.value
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
        <label className="block text-xs text-gray-400 mb-1.5">Colour Scheme</label>
        <input
          type="text"
          value={fields.colorScheme ?? ''}
          onChange={(e) => onChange({ colorScheme: e.target.value })}
          placeholder="e.g. warm earth tones with brass accents, monochrome black and white"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
        />
      </div>

      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Architectural Reference</label>
        <input
          type="text"
          value={fields.architecturalReference ?? ''}
          onChange={(e) => onChange({ architecturalReference: e.target.value })}
          placeholder="e.g. Aesop store aesthetic, Muji retail concept, Apple Store simplicity"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
        />
      </div>
    </div>
  );
}
