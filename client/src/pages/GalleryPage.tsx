import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJobs } from '../hooks/useJobs';
import { ImageCard } from '../components/gallery/ImageCard';
import type { JobStatus } from '../services/jobService';

type FilterStatus = 'all' | JobStatus;

const FILTERS: { label: string; value: FilterStatus }[] = [
  { label: 'All', value: 'all' },
  { label: 'Completed', value: 'completed' },
  { label: 'In Progress', value: 'generating' },
  { label: 'Failed', value: 'failed' },
];

export function GalleryPage() {
  const { jobs, loading, error, refresh } = useJobs();
  const [filter, setFilter] = useState<FilterStatus>('all');

  const filtered = filter === 'all' ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div className="min-h-full">
      {/* Page header */}
      <div className="border-b border-white/[0.06] bg-gray-950/60 backdrop-blur-xl sticky top-0 z-10">
        <div className="px-8 py-5 max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white tracking-tight">Gallery</h1>
            <p className="text-sm text-gray-500 mt-0.5">All generated renders</p>
          </div>
          <Link
            to="/app/profiles"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-all duration-150 shadow-lg shadow-indigo-900/30 hover:-translate-y-px"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Generation
          </Link>
        </div>
      </div>

      <div className="px-8 py-8 max-w-6xl mx-auto">
        {/* Filters */}
        {!loading && !error && jobs.length > 0 && (
          <div className="flex gap-1.5 mb-7">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={[
                  'px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-150',
                  filter === f.value
                    ? 'bg-indigo-600/20 text-indigo-300 ring-1 ring-indigo-500/30'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-white/5',
                ].join(' ')}
              >
                {f.label}
              </button>
            ))}
            {filtered.length > 0 && (
              <span className="ml-auto text-xs text-gray-700 self-center">
                {filtered.length} render{filtered.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            <p className="text-sm text-gray-600">Loading gallery…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <p className="text-sm text-gray-400 mb-1">Something went wrong</p>
            <p className="text-xs text-gray-600 mb-4">{error}</p>
            <button onClick={refresh} className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center mb-5">
              <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-base font-semibold text-gray-200 mb-1.5">No renders yet</p>
            <p className="text-sm text-gray-500 mb-6 max-w-xs leading-relaxed">
              Your generated interior renders will appear here
            </p>
            <Link
              to="/app/profiles"
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-all duration-150"
            >
              Go to Projects
            </Link>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && jobs.length > 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-gray-600">No {filter} renders</p>
            <button onClick={() => setFilter('all')} className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              Show all
            </button>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((job) => (
              <ImageCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
