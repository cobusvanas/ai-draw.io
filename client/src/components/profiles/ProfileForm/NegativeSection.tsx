import type { RenderTemplateFields } from '../../../services/profileService';

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function NegativeSection({ fields, onChange }: Props) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">Negative Prompt</label>
      <textarea
        rows={3}
        value={fields.negativePrompt ?? ''}
        onChange={(e) => onChange({ negativePrompt: e.target.value })}
        placeholder="e.g. blurry, distorted, watermark, text, ugly, deformed, low quality, oversaturated"
        className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
      />
      <p className="mt-1.5 text-xs text-gray-600">Describe what you want to EXCLUDE from the generated image.</p>
    </div>
  );
}
