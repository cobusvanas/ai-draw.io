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
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition-colors">
      {/* Image */}
      <div className="aspect-square bg-gray-800 relative">
        {job.imageUrl ? (
          <img
            src={job.imageUrl}
            alt={job.profileName ?? 'Generated image'}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            {job.status === 'failed' ? (
              <svg className="w-8 h-8 text-red-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : (
              <div className="spinner" />
            )}
          </div>
        )}
        <div className="absolute top-2 left-2">
          <GenerationStatus status={job.status} />
        </div>
      </div>

      {/* Footer */}
      <div className="p-3">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-medium text-gray-300 truncate">
            {job.profileName ?? 'Unknown profile'}
          </p>
          <span className="text-xs text-gray-600 shrink-0 ml-2">{date}</span>
        </div>

        {job.compiledPrompt && (
          <div>
            <button
              onClick={() => setExpanded((v) => !v)}
              className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
            >
              {expanded ? 'Hide prompt ↑' : 'Show prompt ↓'}
            </button>
            {expanded && (
              <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">
                {job.compiledPrompt}
              </p>
            )}
          </div>
        )}

        {job.errorMessage && (
          <p className="mt-1 text-xs text-red-500">{job.errorMessage}</p>
        )}
      </div>
    </div>
  );
}
