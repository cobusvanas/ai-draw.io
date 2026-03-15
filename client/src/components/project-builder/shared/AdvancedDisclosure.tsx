import { useState, type ReactNode } from 'react';

interface AdvancedDisclosureProps {
  label?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function AdvancedDisclosure({
  label = 'Advanced Settings',
  defaultOpen = false,
  children,
}: AdvancedDisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-indigo-400 transition-colors"
      >
        <svg
          className={`w-3 h-3 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
        {label}
      </button>

      {open && <div className="space-y-4 pl-4 border-l border-gray-800">{children}</div>}
    </div>
  );
}
