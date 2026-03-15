import type { GenerateResult } from '../../../services/profileService';

function fmtDuration(ms: number | null): string {
  if (ms == null) return '';
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

interface RenderOutputProps {
  result: GenerateResult;
}

export function RenderOutput({ result }: RenderOutputProps) {
  return (
    <div className="space-y-3">
      {/* Image */}
      <div className="rounded-xl overflow-hidden border border-gray-700 bg-gray-800">
        {result.imageUrl ? (
          <img src={result.imageUrl} alt="Generated interior render" className="w-full block" />
        ) : (
          <div className="aspect-video flex items-center justify-center">
            <p className="text-xs text-gray-600">No image returned</p>
          </div>
        )}
      </div>

      {/* Metadata chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {result.aiEnhanced ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-900/40 border border-indigo-700/50 text-xs text-indigo-300">
            <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            AI enhanced
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-xs text-gray-500">
            Template prompt
          </span>
        )}

        {result.durationMs != null && (
          <span className="px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-xs text-gray-500">
            {fmtDuration(result.durationMs)}
          </span>
        )}

        {result.seed != null && (
          <span className="px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-xs text-gray-500">
            seed {result.seed}
          </span>
        )}
      </div>

      {/* Warnings */}
      {result.warnings?.length > 0 && (
        <div className="rounded-lg border border-amber-800/60 bg-amber-900/20 px-3 py-2 text-xs text-amber-300">
          {result.warnings.map((w, i) => <p key={i}>• {w}</p>)}
        </div>
      )}
    </div>
  );
}
