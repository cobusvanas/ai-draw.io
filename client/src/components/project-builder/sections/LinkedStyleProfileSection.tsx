import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { styleProfileService, type StyleProfileRecord } from '../../../services/profileService';

interface LinkedStyleProfileSectionProps {
  /** Undefined when the project hasn't been saved yet. */
  projectId: string | undefined;
  linkedProfileId: string | null;
  onLinkedProfileChange: (profileId: string | null) => void;
}

export function LinkedStyleProfileSection({
  projectId,
  linkedProfileId,
  onLinkedProfileChange,
}: LinkedStyleProfileSectionProps) {
  const [profiles, setProfiles] = useState<StyleProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    styleProfileService.list()
      .then(setProfiles)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = async (profileId: string | null) => {
    // Same card tapped — deselect (unlink)
    const next = profileId === linkedProfileId ? null : profileId;

    if (!projectId) {
      // Project not saved yet — optimistic local selection only, will be
      // persisted when the project is saved via linkStyleProfile in save flow.
      onLinkedProfileChange(next);
      return;
    }

    setLinking(true);
    setLinkError(null);
    try {
      await styleProfileService.linkToProject(projectId, next);
      onLinkedProfileChange(next);
    } catch (e) {
      setLinkError(e instanceof Error ? e.message : 'Failed to link style profile');
    } finally {
      setLinking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-600 py-3">
        <svg className="w-3.5 h-3.5 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Loading…
      </div>
    );
  }

  const noneSelected = !linkedProfileId;

  return (
    <div className="space-y-3">
      {/* Unsaved notice */}
      {!projectId && (
        <p className="text-xs text-amber-500/80 bg-amber-950/20 border border-amber-800/30 rounded-lg px-3 py-2">
          Selection will be saved when you save the project.
        </p>
      )}

      {/* Card grid */}
      <div className="grid grid-cols-2 gap-2">
        {/* None card */}
        <StyleProfileCard
          profile={null}
          selected={noneSelected}
          disabled={linking}
          onClick={() => handleSelect(null)}
        />

        {profiles.map((p) => (
          <StyleProfileCard
            key={p.id}
            profile={p}
            selected={linkedProfileId === p.id}
            disabled={linking}
            onClick={() => handleSelect(p.id)}
          />
        ))}
      </div>

      {/* Empty state — no profiles exist */}
      {profiles.length === 0 && (
        <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-gray-900/60 border border-gray-800">
          <p className="text-xs text-gray-500">No style profiles yet.</p>
          <Link
            to="/app/style-profiles/new"
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
          >
            Create one →
          </Link>
        </div>
      )}

      {/* Active profile detail */}
      {linkedProfileId && profiles.find((p) => p.id === linkedProfileId) && (() => {
        const p = profiles.find((sp) => sp.id === linkedProfileId)!;
        return p.rawPromptFragment ? (
          <div className="px-3 py-2.5 rounded-lg bg-indigo-950/20 border border-indigo-800/40 space-y-1">
            <p className="text-xs font-medium text-indigo-400">Style fragment injected into every render</p>
            <p className="text-xs text-gray-500 leading-relaxed">{p.rawPromptFragment}</p>
          </div>
        ) : (
          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-amber-950/20 border border-amber-800/30">
            <p className="text-xs text-amber-400/80">Profile has no analysis yet — renders will not use a style fragment.</p>
            <Link
              to={`/app/style-profiles/${p.id}`}
              className="ml-3 shrink-0 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Analyse →
            </Link>
          </div>
        );
      })()}

      {linkError && <p className="text-xs text-red-400">{linkError}</p>}

      {/* Footer link */}
      {profiles.length > 0 && (
        <Link
          to="/app/style-profiles"
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-indigo-400 transition-colors w-fit"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          Manage style profiles
        </Link>
      )}
    </div>
  );
}

// ─── Style Profile Card ────────────────────────────────────────────────────────

function StyleProfileCard({
  profile,
  selected,
  disabled,
  onClick,
}: {
  profile: StyleProfileRecord | null;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const isNone = profile === null;
  const moodboardUrls = (!isNone ? (profile.moodboardUrls as string[]) : []) ?? [];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full text-left rounded-xl border overflow-hidden transition-all ${
        selected
          ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-950/20'
          : 'border-gray-800 hover:border-gray-600 bg-gray-900/40'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {/* Thumbnail strip or placeholder */}
      <div className="h-14 flex overflow-hidden bg-gray-900/60">
        {isNone ? (
          <div className="flex-1 flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>
        ) : moodboardUrls.length > 0 ? (
          moodboardUrls.slice(0, 3).map((url, i) => (
            <div key={i} className="flex-1 overflow-hidden">
              <img src={url} alt="" className="w-full h-full object-cover" />
            </div>
          ))
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>

      {/* Label */}
      <div className="px-3 py-2.5">
        <p className={`text-xs font-semibold truncate ${selected ? 'text-indigo-200' : 'text-gray-200'}`}>
          {isNone ? 'No style' : profile.name}
        </p>
        <p className="text-xs text-gray-600 mt-0.5 truncate">
          {isNone
            ? 'Render without a style profile'
            : profile.rawPromptFragment
              ? profile.furnitureStyle || 'Analysed'
              : 'No analysis yet'}
        </p>
      </div>
    </button>
  );
}
