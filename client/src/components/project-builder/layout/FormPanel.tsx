import type { ReactNode } from 'react';
import { SaveStatusIndicator } from '../shared/SaveStatusIndicator';

interface FormPanelProps {
  children: ReactNode;
  onBack: () => void;
  saving: boolean;
  saveError: string | null;
  lastSaved: Date | null;
  onSave: () => void;
}

export function FormPanel({
  children,
  onBack,
  saving,
  saveError,
  lastSaved,
  onSave,
}: FormPanelProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Projects
        </button>

        <div className="flex items-center gap-4">
          <SaveStatusIndicator saving={saving} lastSaved={lastSaved} error={saveError} />
          <button
            onClick={onSave}
            disabled={saving}
            className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-500 transition-colors disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-2xl mx-auto space-y-5 pb-16">
          {children}
        </div>
      </div>
    </div>
  );
}
