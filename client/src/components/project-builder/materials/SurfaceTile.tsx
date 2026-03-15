import type { ReactElement } from 'react';
import type { SurfaceKey } from '../hooks/useProjectBuilder';

const SURFACE_ICONS: Record<SurfaceKey, ReactElement> = {
  floor: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M5 21V9l7-6 7 6v12" />
    </svg>
  ),
  wall: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
      <line x1="9" y1="3" x2="9" y2="9" />
      <line x1="15" y1="9" x2="15" y2="15" />
      <line x1="9" y1="15" x2="9" y2="21" />
    </svg>
  ),
  ceiling: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M5 6v4m14-4v4M3 6l2-3h14l2 3" />
    </svg>
  ),
  counter: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="2" y="10" width="20" height="6" rx="1" />
      <line x1="6" y1="16" x2="6" y2="21" />
      <line x1="18" y1="16" x2="18" y2="21" />
    </svg>
  ),
  shelving: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
      <line x1="5" y1="6" x2="5" y2="18" />
      <line x1="19" y1="6" x2="19" y2="18" />
    </svg>
  ),
  featureWall: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <path strokeLinecap="round" d="M3 8h4m0 0v4m0-4 4 4m0 0h4m-4 0v4m0-4 4 4" />
    </svg>
  ),
};

const SURFACE_LABELS: Record<SurfaceKey, string> = {
  floor:       'Floor',
  wall:        'Walls',
  ceiling:     'Ceiling',
  counter:     'Counter',
  shelving:    'Shelving',
  featureWall: 'Feature Wall',
};

interface SurfaceTileProps {
  surfaceKey: SurfaceKey;
  currentMaterial: string | undefined;
  isActive: boolean;
  onClick: () => void;
}

export function SurfaceTile({ surfaceKey, currentMaterial, isActive, onClick }: SurfaceTileProps) {
  const label = SURFACE_LABELS[surfaceKey];
  const icon = SURFACE_ICONS[surfaceKey];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border transition-all cursor-pointer min-w-0 flex-1 ${
        isActive
          ? 'border-indigo-500 bg-indigo-950/30 text-indigo-300'
          : currentMaterial
            ? 'border-gray-700 text-gray-300 hover:border-indigo-500/50'
            : 'border-dashed border-gray-700 text-gray-600 hover:border-gray-500'
      }`}
    >
      {icon}
      <span className="text-xs font-medium">{label}</span>
      {currentMaterial && (
        <span className="text-xs text-gray-500 truncate w-full text-center leading-tight">
          {currentMaterial.replace(/_/g, ' ')}
        </span>
      )}
    </button>
  );
}
