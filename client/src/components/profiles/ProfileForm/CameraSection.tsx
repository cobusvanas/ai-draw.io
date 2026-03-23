import type { RenderTemplateFields, CameraPreset } from '../../../services/profileService';

const CAMERA_OPTIONS: { value: CameraPreset; label: string; description: string }[] = [
  {
    value: 'entrance_perspective',
    label: 'Entrance Perspective',
    description: 'Shot from the entrance · Full depth view · Natural customer POV',
  },
  {
    value: 'corner_perspective',
    label: 'Corner Perspective',
    description: 'Diagonal corner shot · Two walls visible · Spatial depth emphasis',
  },
  {
    value: 'counter_focus',
    label: 'Counter Focus',
    description: 'Service counter centred · Hero product display · Shallow depth of field',
  },
  {
    value: 'wide_24mm_overview',
    label: 'Wide 24mm Overview',
    description: '24mm ultra-wide · Full room capture · Architectural overview',
  },
  {
    value: 'eye_level_35mm',
    label: 'Eye Level 35mm',
    description: '35mm at 1.6m · Natural human perspective · Balanced proportions',
  },
  {
    value: 'top_down_plan',
    label: 'Top-Down Plan',
    description: 'Overhead bird\'s-eye · Floor plan clarity · Layout communication',
  },
];

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (u: Partial<RenderTemplateFields>) => void;
}

export function CameraSection({ fields, onChange }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-gray-400 mb-2">
          Camera Preset <span className="text-red-400">*</span>
        </label>
        <div className="grid grid-cols-1 gap-2">
          {CAMERA_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => onChange({ cameraPreset: o.value })}
              className={`text-left px-3 py-2.5 rounded-lg border transition-all ${
                fields.cameraPreset === o.value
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
    </div>
  );
}
