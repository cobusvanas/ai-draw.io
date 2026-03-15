import type { RenderTemplateFields } from '../../../services/profileService';

const SHOP_TYPE_PRESETS = [
  'Clothing Boutique', 'Coffee Shop', 'Pharmacy', 'Bookstore',
  'Jewellery Store', 'Electronics', 'Home Decor', 'Bakery',
  'Florist', 'Optician', 'Cosmetics', 'Shoe Store',
];

interface ProjectOverviewSectionProps {
  name: string;
  clientName: string;
  fields: Partial<RenderTemplateFields>;
  onNameChange: (v: string) => void;
  onClientNameChange: (v: string) => void;
  onFieldChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function ProjectOverviewSection({
  name,
  clientName,
  fields,
  onNameChange,
  onClientNameChange,
  onFieldChange,
}: ProjectOverviewSectionProps) {
  return (
    <div className="space-y-4">
      {/* Project name — large, borderless */}
      <div>
        <input
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Project name"
          className="w-full bg-transparent border-0 border-b border-gray-800 pb-1 text-2xl font-bold text-gray-100 placeholder-gray-700 focus:outline-none focus:border-indigo-500 transition-colors"
        />
        <input
          type="text"
          value={clientName}
          onChange={(e) => onClientNameChange(e.target.value)}
          placeholder="Client name (optional)"
          className="w-full mt-1.5 bg-transparent border-0 border-b border-gray-800/50 pb-1 text-sm text-gray-400 placeholder-gray-700 focus:outline-none focus:border-indigo-500/50 transition-colors"
        />
      </div>

      {/* Shop type */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">
          Shop Type
          <span className="ml-1.5 text-red-400/60 font-normal">required</span>
        </label>
        {/* Preset chips */}
        <div className="flex flex-wrap gap-1.5 mb-2">
          {SHOP_TYPE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onFieldChange({ shopType: preset })}
              className={`px-2.5 py-1 text-xs rounded-full border transition-all whitespace-nowrap ${
                fields.shopType === preset
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        {/* Custom input */}
        <input
          type="text"
          value={fields.shopType || ''}
          onChange={(e) => onFieldChange({ shopType: e.target.value })}
          placeholder="Or describe your space type…"
          className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>

      {/* Space description */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">
          Space Description
          <span className="ml-1.5 text-gray-600 font-normal">optional</span>
        </label>
        <textarea
          rows={2}
          value={fields.spaceDescription || ''}
          onChange={(e) => onFieldChange({ spaceDescription: e.target.value || undefined })}
          placeholder="Additional context about the space, size, or feel…"
          className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none leading-relaxed"
        />
      </div>
    </div>
  );
}
