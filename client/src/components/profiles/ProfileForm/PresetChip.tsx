interface Props {
  label: string;
  onClick: () => void;
  active?: boolean;
}

export function PresetChip({ label, onClick, active }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 text-xs rounded-full border transition-all whitespace-nowrap ${
        active
          ? 'bg-indigo-600 border-indigo-500 text-white'
          : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-indigo-500 hover:text-indigo-300'
      }`}
    >
      {label}
    </button>
  );
}
