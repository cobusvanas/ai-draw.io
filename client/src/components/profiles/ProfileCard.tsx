import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ProfileSummary } from '../../services/profileService';

interface Props {
  profile: ProfileSummary;
  lastImageUrl?: string;
  onDelete: (id: string) => void;
  onGenerate: (id: string) => void;
  generating?: boolean;
}

export function ProfileCard({ profile, lastImageUrl, onDelete, onGenerate, generating }: Props) {
  const [imgError, setImgError] = useState(false);
  const updated = new Date(profile.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="group flex flex-col rounded-2xl border border-white/[0.07] bg-gray-900/60 overflow-hidden hover:border-white/[0.12] hover:bg-gray-900/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30">
      {/* Render preview or placeholder */}
      <div className="h-40 bg-gradient-to-br from-gray-800/80 to-gray-900/80 flex items-center justify-center relative overflow-hidden">
        {lastImageUrl && !imgError ? (
          <>
            <img
              src={lastImageUrl}
              alt={`Last render for ${profile.name}`}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              onError={() => setImgError(true)}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </>
        ) : (
          <>
            <div className="absolute inset-0 opacity-[0.04]" style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '20px 20px',
            }} />
            <svg className="w-10 h-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
            </svg>
          </>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-100 truncate">{profile.name}</h3>
          {profile.description && (
            <p className="mt-0.5 text-xs text-gray-500 truncate">
              {profile.description}
            </p>
          )}
          <p className="mt-2 text-[11px] text-gray-700">Updated {updated}</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1 border-t border-white/[0.05]">
          <Link
            to={`/app/profiles/${profile.id}`}
            className="flex-1 text-center px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-gray-400 hover:bg-white/10 hover:text-gray-100 transition-colors border border-white/[0.06]"
          >
            Open
          </Link>
          <button
            onClick={() => onGenerate(profile.id)}
            disabled={generating}
            className="flex-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600/90 text-white hover:bg-indigo-500 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generating ? 'Generating…' : 'Generate'}
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete "${profile.name}"?`)) onDelete(profile.id);
            }}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-700 hover:bg-red-500/10 hover:text-red-400 transition-colors"
            aria-label="Delete profile"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
