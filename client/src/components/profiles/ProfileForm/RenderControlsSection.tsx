import type {
  RenderTemplateFields,
  PhotorealisticLevel, TextureSharpness,
  DepthOfField, ReflectionIntensity, ShadowSoftness,
} from '../../../services/profileService';

function ChipRow<T extends string>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value?: T;
  options: { value: T; label: string }[];
  onSelect: (v: T) => void;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1.5">{label}</label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onSelect(o.value)}
            className={`px-2.5 py-1 text-xs rounded-full border transition-all whitespace-nowrap ${
              value === o.value
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (u: Partial<RenderTemplateFields>) => void;
}

export function RenderControlsSection({ fields, onChange }: Props) {
  const handleSeedChange = (raw: string) => {
    if (raw === '') { onChange({ seed: null }); return; }
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n >= 0) onChange({ seed: n });
  };

  return (
    <div className="space-y-4">
      <ChipRow<PhotorealisticLevel>
        label="Photorealistic Level"
        value={fields.photorealisticLevel}
        options={[
          { value: 'concept',  label: 'Concept' },
          { value: 'standard', label: 'Standard' },
          { value: 'high',     label: 'High' },
          { value: 'ultra',    label: 'Ultra' },
        ]}
        onSelect={(v) => onChange({ photorealisticLevel: v })}
      />

      <ChipRow<TextureSharpness>
        label="Texture Sharpness"
        value={fields.textureSharpness}
        options={[
          { value: 'soft',        label: 'Soft' },
          { value: 'standard',    label: 'Standard' },
          { value: 'sharp',       label: 'Sharp' },
          { value: 'ultra_sharp', label: 'Ultra Sharp' },
        ]}
        onSelect={(v) => onChange({ textureSharpness: v })}
      />

      <ChipRow<DepthOfField>
        label="Depth of Field"
        value={fields.depthOfField}
        options={[
          { value: 'none',     label: 'None' },
          { value: 'subtle',   label: 'Subtle' },
          { value: 'moderate', label: 'Moderate' },
          { value: 'strong',   label: 'Strong' },
        ]}
        onSelect={(v) => onChange({ depthOfField: v })}
      />

      <ChipRow<ReflectionIntensity>
        label="Reflection Intensity"
        value={fields.reflectionIntensity}
        options={[
          { value: 'none',     label: 'None' },
          { value: 'subtle',   label: 'Subtle' },
          { value: 'moderate', label: 'Moderate' },
          { value: 'strong',   label: 'Strong' },
        ]}
        onSelect={(v) => onChange({ reflectionIntensity: v })}
      />

      <ChipRow<ShadowSoftness>
        label="Shadow Softness"
        value={fields.shadowSoftness}
        options={[
          { value: 'hard',     label: 'Hard' },
          { value: 'medium',   label: 'Medium' },
          { value: 'soft',     label: 'Soft' },
          { value: 'diffused', label: 'Diffused' },
        ]}
        onSelect={(v) => onChange({ shadowSoftness: v })}
      />

      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Seed Value</label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={2147483647}
            value={fields.seed ?? ''}
            onChange={(e) => handleSeedChange(e.target.value)}
            placeholder="Leave blank for random"
            className="w-48 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => onChange({ seed: Math.floor(Math.random() * 2147483647) })}
            className="px-3 py-2 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:border-indigo-500 hover:text-indigo-300 transition-all"
          >
            Randomise
          </button>
          {fields.seed != null && (
            <button
              type="button"
              onClick={() => onChange({ seed: null })}
              className="px-3 py-2 text-xs text-gray-600 hover:text-gray-400 transition-all"
            >
              Clear
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-gray-600">
          Fix a seed to reproduce the same render from this template.
        </p>
      </div>
    </div>
  );
}
