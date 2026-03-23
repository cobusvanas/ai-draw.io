import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfiles } from '../hooks/useProfiles';
import { ProfileCard } from '../components/profiles/ProfileCard';
import { profileService } from '../services/profileService';
import { jobService } from '../services/jobService';

export function ProfilesListPage() {
  const { profiles, loading, error, refresh, deleteProfile } = useProfiles();
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [lastImageByProfile, setLastImageByProfile] = useState<Record<string, string>>({});
  const navigate = useNavigate();

  // Build a profileId → latest imageUrl map from all completed jobs
  useEffect(() => {
    jobService.list().then((jobs) => {
      const map: Record<string, string> = {};
      for (const job of jobs) {
        if (job.status === 'completed' && job.imageUrl && job.profileId && !map[job.profileId]) {
          map[job.profileId] = job.imageUrl;
        }
      }
      setLastImageByProfile(map);
    }).catch(() => {});
  }, []);

  const handleGenerate = async (id: string) => {
    setGeneratingId(id);
    setGenerateError(null);
    try {
      await profileService.generate(id);
      navigate('/app/gallery');
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : 'Generation failed');
      setGeneratingId(null);
    }
  };

  return (
    <div className="min-h-full">
      {/* Page header */}
      <div className="border-b border-white/[0.06] bg-gray-950/60 backdrop-blur-xl sticky top-0 z-10">
        <div className="px-8 py-5 max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white tracking-tight">Projects</h1>
            <p className="text-sm text-gray-500 mt-0.5">Interior render projects for your clients</p>
          </div>
          <Link
            to="/app/profiles/new"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-all duration-150 shadow-lg shadow-indigo-900/30 hover:shadow-indigo-900/50 hover:-translate-y-px"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Project
          </Link>
        </div>
      </div>

      <div className="px-8 py-8 max-w-6xl mx-auto">
        {generateError && (
          <div className="mb-6 flex items-start gap-3 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-300">
            <svg className="w-4 h-4 mt-0.5 shrink-0 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {generateError}
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-32">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              <p className="text-sm text-gray-600">Loading projects…</p>
            </div>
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

        {!loading && !error && profiles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center mb-5">
              <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
              </svg>
            </div>
            <p className="text-base font-semibold text-gray-200 mb-1.5">No projects yet</p>
            <p className="text-sm text-gray-500 mb-6 max-w-xs leading-relaxed">
              Create a project, upload a wireframe, and generate photorealistic interior renders
            </p>
            <Link
              to="/app/profiles/new"
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-all duration-150 shadow-lg shadow-indigo-900/30"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Create first project
            </Link>
          </div>
        )}

        {!loading && !error && profiles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                lastImageUrl={lastImageByProfile[profile.id]}
                onDelete={deleteProfile}
                onGenerate={handleGenerate}
                generating={generatingId === profile.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
