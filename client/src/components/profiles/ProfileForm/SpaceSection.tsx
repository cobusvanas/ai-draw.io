import type { RenderTemplateFields } from '../../../services/profileService';

const SHOP_TYPE_PRESETS = [
  "Women's fashion boutique",
  'Specialty coffee shop',
  'Jewellery store',
  'Men\'s clothing store',
  'Barbershop',
  'Pharmacy',
  'Bookstore',
  'Florist',
  'Electronics store',
  'Shoe store',
  'Skincare & beauty',
  'Wine & spirits',
  'Gallery & art space',
  'Homewares & lifestyle',
];

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (u: Partial<RenderTemplateFields>) => void;
}

export function SpaceSection({ fields, onChange }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Shop / Space Type <span className="text-red-400">*</span></label>
        <input
          type="text"
          value={fields.shopType ?? ''}
          onChange={(e) => onChange({ shopType: e.target.value })}
          placeholder="e.g. Women's fashion boutique, Specialty coffee shop"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
        />
        <div className="flex flex-wrap gap-1.5 mt-2">
          {SHOP_TYPE_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange({ shopType: p })}
              className={`px-2.5 py-1 text-xs rounded-full border transition-all whitespace-nowrap ${
                fields.shopType === p
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Space Concept Description</label>
        <textarea
          value={fields.spaceDescription ?? ''}
          onChange={(e) => onChange({ spaceDescription: e.target.value })}
          placeholder="Brief description of the concept, e.g. 'A compact 60m² boutique in a converted Victorian terrace with a focus on sustainable fashion'"
          rows={3}
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
        />
      </div>
    </div>
  );
}
