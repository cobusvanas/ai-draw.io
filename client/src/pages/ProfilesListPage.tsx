import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfiles } from '../hooks/useProfiles';
import { ProfileCard } from '../components/profiles/ProfileCard';
import { profileService } from '../services/profileService';

export function ProfilesListPage() {
  const { profiles, loading, error, refresh, deleteProfile } = useProfiles();
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const navigate = useNavigate();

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
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Projects</h1>
          <p className="text-sm text-gray-500 mt-0.5">Interior render projects for your clients</p>
        </div>
        <Link
          to="/app/profiles/new"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-500 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Project
        </Link>
      </div>

      {generateError && (
        <div className="mb-4 px-4 py-3 bg-red-900/30 border border-red-800 rounded-lg text-sm text-red-300">
          {generateError}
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

      {!loading && !error && profiles.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-400 font-medium mb-1">No projects yet</p>
          <p className="text-gray-600 text-sm mb-5">Create your first render project to start generating interior renders</p>
          <Link
            to="/app/profiles/new"
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-500 transition-colors"
          >
            New Project
          </Link>
        </div>
      )}

      {!loading && !error && profiles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onDelete={deleteProfile}
              onGenerate={handleGenerate}
              generating={generatingId === profile.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
