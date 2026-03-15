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
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Gallery</h1>
          <p className="text-sm text-gray-500 mt-0.5">All your generated images</p>
        </div>
        <Link
          to="/app/profiles"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-500 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Generation
        </Link>
      </div>

      {/* Filters */}
      {!loading && !error && jobs.length > 0 && (
        <div className="flex gap-2 mb-5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                filter === f.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200',
              ].join(' ')}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="spinner" />
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-sm text-red-400 mb-3">{error}</p>
          <button onClick={refresh} className="text-sm text-indigo-400 hover:text-indigo-300">
            Try again
          </button>
        </div>
      )}

      {!loading && !error && jobs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-gray-400 font-medium mb-1">No images yet</p>
          <p className="text-gray-600 text-sm mb-5">Generate images from your prompt profiles</p>
          <Link
            to="/app/profiles"
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-500 transition-colors"
          >
            Go to Profiles
          </Link>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && jobs.length > 0 && (
        <p className="text-center text-sm text-gray-600 py-8">No {filter} images.</p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((job) => (
            <ImageCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
