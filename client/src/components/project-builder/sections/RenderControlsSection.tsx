import type { RenderTemplateFields, PhotorealisticLevel, TextureSharpness, DepthOfField, ReflectionIntensity, ShadowSoftness, AspectRatio } from '../../../services/profileService';
import { AdvancedDisclosure } from '../shared/AdvancedDisclosure';

function ChipRow<T extends string>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onSelect: (v: T | undefined) => void;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-gray-400 mb-1.5">{label}</div>
      <div className="flex gap-1.5 flex-wrap">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(value === opt.value ? undefined : opt.value)}
            className={`px-2.5 py-1 text-xs rounded-full border transition-all whitespace-nowrap ${
              value === opt.value
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface RenderControlsSectionProps {
  fields: Partial<RenderTemplateFields>;
  onChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function RenderControlsSection({ fields, onChange }: RenderControlsSectionProps) {
  const seedLocked = fields.seed != null;

  const handleSeedLockToggle = () => {
    if (seedLocked) {
      onChange({ seed: null });
    } else {
      onChange({ seed: Math.floor(Math.random() * 2147483647) });
    }
  };

  const ASPECT_RATIOS: { value: AspectRatio; label: string }[] = [
    { value: '16:9', label: '16:9' },
    { value: '4:3',  label: '4:3'  },
    { value: '1:1',  label: '1:1'  },
    { value: '9:16', label: '9:16' },
  ];

  return (
    <div className="space-y-4">
      {/* Aspect ratio */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">Output Aspect Ratio</label>
        <div className="flex gap-1.5">
          {ASPECT_RATIOS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => onChange({ aspectRatio: value })}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                (fields.aspectRatio ?? '16:9') === value
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quality — always visible */}
      <ChipRow<PhotorealisticLevel>
        label="Quality"
        value={fields.photorealisticLevel}
        options={[
          { value: 'concept',  label: 'Concept' },
          { value: 'standard', label: 'Standard' },
          { value: 'high',     label: 'High' },
          { value: 'ultra',    label: 'Ultra' },
        ]}
        onSelect={(v) => onChange({ photorealisticLevel: v })}
      />

      {/* Depth of field — always visible */}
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

      {/* Advanced controls — collapsible */}
      <AdvancedDisclosure label="Advanced Render Settings">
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
      </AdvancedDisclosure>

      {/* Seed / Reproducibility */}
      <AdvancedDisclosure label="Seed / Reproducibility" defaultOpen={seedLocked}>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-gray-400">Seed Lock</div>
              <div className="text-xs text-gray-600 mt-0.5">
                {seedLocked ? `Locked to seed ${fields.seed}` : 'Random each generation'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSeedLockToggle}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-all ${
                seedLocked
                  ? 'bg-indigo-900/40 border-indigo-700 text-indigo-300 hover:bg-indigo-900/60'
                  : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-gray-600'
              }`}
            >
              {seedLocked ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Locked
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                  </svg>
                  Unlocked
                </>
              )}
            </button>
          </div>

          {seedLocked && (
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                max={2147483647}
                value={fields.seed ?? ''}
                onChange={(e) => onChange({ seed: parseInt(e.target.value) || null })}
                className="flex-1 px-3 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => onChange({ seed: Math.floor(Math.random() * 2147483647) })}
                className="px-2.5 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-gray-400 hover:text-gray-200 hover:border-gray-600 transition-colors"
                title="Randomise seed"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </AdvancedDisclosure>

      {/* Negative prompt */}
      <AdvancedDisclosure label="Negative Prompt">
        <div>
          <div className="text-xs text-gray-600 mb-2">Describe elements to exclude from the render</div>
          <textarea
            rows={3}
            value={fields.negativePrompt || ''}
            onChange={(e) => onChange({ negativePrompt: e.target.value || undefined })}
            placeholder="e.g. people, blurry, distorted, low quality, cluttered"
            className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none leading-relaxed"
          />
        </div>
      </AdvancedDisclosure>
    </div>
  );
}
