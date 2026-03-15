import { useState, type ReactNode } from 'react';

interface SectionWrapperProps {
  label: string;
  badge?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
  summary?: string; // shown when collapsed + has values
}

export function SectionWrapper({
  label,
  badge,
  collapsible = false,
  defaultOpen = true,
  children,
  summary,
}: SectionWrapperProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = !collapsible || open;

  return (
    <div className="border border-gray-800 rounded-2xl overflow-hidden">
      <div
        className={`px-5 py-4 flex items-center justify-between ${
          collapsible ? 'cursor-pointer hover:bg-gray-900/50 transition-colors select-none' : ''
        }`}
        onClick={collapsible ? () => setOpen((v) => !v) : undefined}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold text-gray-100">{label}</span>
          {badge && (
            <span className="px-1.5 py-0.5 text-xs bg-indigo-900/60 text-indigo-300 border border-indigo-800/50 rounded-full">
              {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {collapsible && !open && summary && (
            <span className="text-xs text-gray-500 truncate max-w-48">{summary}</span>
          )}
          {collapsible && (
            <svg
              className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="px-5 pb-5 pt-1 border-t border-gray-800/60 space-y-4">
          {children}
        </div>
      )}
    </div>
  );
}
