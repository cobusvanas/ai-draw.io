import { useState } from 'react';
import type { GenerationJob } from '../../services/jobService';
import { GenerationStatus } from './GenerationStatus';

interface Props {
  job: GenerationJob;
}

export function ImageCard({ job }: Props) {
  const [expanded, setExpanded] = useState(false);

  const date = new Date(job.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="group flex flex-col rounded-2xl border border-white/[0.07] bg-gray-900/60 overflow-hidden hover:border-white/[0.12] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30">
      {/* Image — 16:9 for interior renders */}
      <div className="aspect-video bg-gray-800/80 relative overflow-hidden">
        {job.imageUrl ? (
          <>
            <img
              src={job.imageUrl}
              alt={job.profileName ?? 'Generated render'}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
            />
            {/* Gradient overlay on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Subtle grid pattern */}
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '16px 16px',
            }} />
            {job.status === 'failed' ? (
              <div className="flex flex-col items-center gap-2">
                <svg className="w-8 h-8 text-red-500/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="text-xs text-red-400/70">Generation failed</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-6 h-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                <span className="text-xs text-gray-600">Generating…</span>
              </div>
            )}
          </div>
        )}
        <div className="absolute top-2 left-2">
          <GenerationStatus status={job.status} />
        </div>
      </div>

      {/* Footer */}
      <div className="p-3.5 flex-1 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium text-gray-300 truncate leading-relaxed">
            {job.profileName ?? 'Unknown project'}
          </p>
          <span className="text-[11px] text-gray-700 shrink-0">{date}</span>
        </div>

        {job.compiledPrompt && (
          <div>
            <button
              onClick={() => setExpanded((v) => !v)}
              className="text-[11px] text-gray-700 hover:text-gray-400 transition-colors flex items-center gap-1"
            >
              <svg className={`w-2.5 h-2.5 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
              {expanded ? 'Hide prompt' : 'View prompt'}
            </button>
            {expanded && (
              <p className="mt-1.5 text-[11px] text-gray-600 leading-relaxed line-clamp-4">
                {job.compiledPrompt}
              </p>
            )}
          </div>
        )}

        {job.errorMessage && (
          <p className="text-[11px] text-red-400/80 leading-relaxed">{job.errorMessage}</p>
        )}
      </div>
    </div>
  );
}
