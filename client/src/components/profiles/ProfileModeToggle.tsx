import type { ProfileMode } from '../../services/profileService';

interface Props {
  mode: ProfileMode;
  onChange: (mode: ProfileMode) => void;
  disabled?: boolean;
}

export function ProfileModeToggle({ mode, onChange, disabled = false }: Props) {
  return (
    <div className="inline-flex items-center rounded-lg border border-gray-700 bg-gray-900 p-0.5 gap-0.5">
      <ModeButton
        label="Basic"
        description="AI-guided"
        active={mode === 'basic'}
        disabled={disabled}
        onClick={() => onChange('basic')}
        icon={
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        }
      />
      <ModeButton
        label="Advanced"
        description="Full control"
        active={mode === 'advanced'}
        disabled={disabled}
        onClick={() => onChange('advanced')}
        icon={
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
        }
      />
    </div>
  );
}

function ModeButton({
  label,
  description,
  active,
  disabled,
  onClick,
  icon,
}: {
  label: string;
  description: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
        active
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      <span className={active ? 'text-indigo-200' : 'text-gray-500'}>{icon}</span>
      <span>{label}</span>
      <span className={['text-xs', active ? 'text-indigo-300' : 'text-gray-600'].join(' ')}>
        {description}
      </span>
    </button>
  );
}
