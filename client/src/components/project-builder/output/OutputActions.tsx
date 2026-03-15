import { Link } from 'react-router-dom';

interface OutputActionsProps {
  onRegenerate: () => void;
  onDuplicate: () => void;
  generating: boolean;
  hasSeed: boolean;
  seedValue?: number | null;
}

export function OutputActions({
  onRegenerate,
  onDuplicate,
  generating,
  hasSeed,
  seedValue,
}: OutputActionsProps) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button
          onClick={onRegenerate}
          disabled={generating}
          className="flex-1 py-2 rounded-lg border border-gray-700 bg-gray-800/60 text-xs font-medium text-gray-300 hover:bg-gray-700 hover:text-gray-100 transition-colors disabled:opacity-40 flex items-center justify-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {hasSeed ? `Same seed (${seedValue})` : 'Regenerate'}
        </button>

        <button
          onClick={onDuplicate}
          className="flex-1 py-2 rounded-lg border border-gray-700 bg-gray-800/60 text-xs font-medium text-gray-300 hover:bg-gray-700 hover:text-gray-100 transition-colors flex items-center justify-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Duplicate
        </button>
      </div>

      <Link
        to="/app/gallery"
        className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-xs text-gray-500 hover:text-gray-300 transition-colors"
      >
        View in Gallery
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
        </svg>
      </Link>
    </div>
  );
}
