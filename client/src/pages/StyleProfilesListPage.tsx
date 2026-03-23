import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { styleProfileService, type StyleProfileRecord } from '../services/profileService';

export function StyleProfilesListPage() {
  const [profiles, setProfiles] = useState<StyleProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await styleProfileService.list();
      setProfiles(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load style profiles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this style profile? Projects that use it will lose their linked style.')) return;
    setDeletingId(id);
    try {
      await styleProfileService.delete(id);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-full">
      {/* Page header */}
      <div className="border-b border-white/[0.06] bg-gray-950/60 backdrop-blur-xl sticky top-0 z-10">
        <div className="px-8 py-5 max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white tracking-tight">Style Profiles</h1>
            <p className="text-sm text-gray-500 mt-0.5">Reusable visual styles — link to any project</p>
          </div>
          <Link
            to="/app/style-profiles/new"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-all duration-150 shadow-lg shadow-indigo-900/30 hover:-translate-y-px"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Style Profile
          </Link>
        </div>
      </div>

      <div className="px-8 py-8 max-w-6xl mx-auto">
        {loading && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            <p className="text-sm text-gray-600">Loading style profiles…</p>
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
            <button onClick={load} className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && profiles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center mb-5">
              <svg className="w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
            </div>
            <p className="text-base font-semibold text-gray-200 mb-1.5">No style profiles yet</p>
            <p className="text-sm text-gray-500 mb-6 max-w-sm leading-relaxed">
              Upload mood board images and let Gemini extract a consistent visual style for your renders
            </p>
            <Link
              to="/app/style-profiles/new"
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-all duration-150 shadow-lg shadow-indigo-900/30"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Create first style profile
            </Link>
          </div>
        )}

        {!loading && !error && profiles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((profile) => (
              <StyleProfileCard
                key={profile.id}
                profile={profile}
                deleting={deletingId === profile.id}
                onEdit={() => navigate(`/app/style-profiles/${profile.id}`)}
                onDelete={() => handleDelete(profile.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Card ──────────────────────────────────────────────────────────────────────

function StyleProfileCard({
  profile,
  deleting,
  onEdit,
  onDelete,
}: {
  profile: StyleProfileRecord;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const moodboardUrls = (profile.moodboardUrls as string[]) ?? [];
  const hasAnalysis = !!profile.rawPromptFragment;

  return (
    <div className="group flex flex-col rounded-2xl border border-white/[0.07] bg-gray-900/60 overflow-hidden hover:border-white/[0.12] hover:bg-gray-900/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30">
      {/* Mood board thumbnail strip */}
      <div className="flex h-32 bg-gray-800/60 relative overflow-hidden">
        {moodboardUrls.length > 0 ? (
          <>
            {moodboardUrls.slice(0, 3).map((url, i) => (
              <div key={i} className="flex-1 relative overflow-hidden border-r border-black/20 last:border-r-0 group-hover:scale-[1.02] transition-transform duration-500">
                <img src={url} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
          </>
        ) : (
          <>
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '16px 16px',
            }} />
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
              <svg className="w-8 h-8 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs text-gray-700">No mood board yet</span>
            </div>
          </>
        )}

        {/* Analysis badge over the image */}
        {hasAnalysis && (
          <div className="absolute bottom-2 right-2">
            <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-950/80 text-emerald-300 border border-emerald-700/40 rounded-full text-[10px] font-medium backdrop-blur-sm">
              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Analysed
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-100 leading-tight truncate">{profile.name}</h3>

          {hasAnalysis ? (
            <div className="mt-1.5 space-y-0.5">
              {profile.furnitureStyle && (
                <p className="text-xs text-gray-500 line-clamp-1">
                  <span className="text-gray-700">Style · </span>{profile.furnitureStyle}
                </p>
              )}
              {profile.colourRange && (
                <p className="text-xs text-gray-500 line-clamp-1">
                  <span className="text-gray-700">Colour · </span>{profile.colourRange}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-xs text-gray-700">Upload mood board images to analyse</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/[0.05] mt-auto">
          <button
            onClick={onEdit}
            className="flex-1 px-3 py-1.5 bg-white/5 border border-white/[0.06] text-gray-400 text-xs font-medium rounded-lg hover:bg-white/10 hover:text-gray-100 transition-colors"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            disabled={deleting}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-700 hover:bg-red-500/10 hover:text-red-400 transition-colors disabled:opacity-40"
          >
            {deleting ? (
              <div className="w-3.5 h-3.5 border border-gray-600 border-t-gray-400 rounded-full animate-spin" />
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
