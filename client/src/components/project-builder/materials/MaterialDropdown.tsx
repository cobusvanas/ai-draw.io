interface MaterialDropdownProps<T extends string> {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onSelect: (v: T | undefined) => void;
}

export function MaterialDropdown<T extends string>({
  label,
  value,
  options,
  onSelect,
}: MaterialDropdownProps<T>) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-400">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onSelect(undefined)}
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
          >
            Clear
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(opt.value === value ? undefined : opt.value)}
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
