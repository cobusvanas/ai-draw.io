interface SaveStatusIndicatorProps {
  saving: boolean;
  lastSaved: Date | null;
  error: string | null;
}

export function SaveStatusIndicator({ saving, lastSaved, error }: SaveStatusIndicatorProps) {
  if (error) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-red-400">
        <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
        Save failed
      </span>
    );
  }

  if (saving) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-gray-500">
        <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Saving…
      </span>
    );
  }

  if (lastSaved) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-gray-600">
        <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
        Saved
      </span>
    );
  }

  return (
    <span className="text-xs text-gray-700">Unsaved</span>
  );
}
