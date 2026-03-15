import type { ReactNode } from 'react';

interface Props {
  id: string;
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  onRemove: () => void;
  children: ReactNode;
}

export function SectionBlock({ label, isOpen, onToggle, onRemove, children }: Props) {
  return (
    <div className="border border-gray-800 rounded-xl overflow-hidden group">
      <div className="flex items-center">
        <button
          type="button"
          onClick={onToggle}
          className="flex-1 flex items-center justify-between px-4 py-3 text-left hover:bg-gray-800/50 transition-colors"
        >
          <span className="text-sm font-semibold text-gray-200">{label}</span>
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform duration-200 mr-2 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          title="Remove section"
          className="px-3 py-3 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-gray-800/60">
          {children}
        </div>
      )}
    </div>
  );
}
