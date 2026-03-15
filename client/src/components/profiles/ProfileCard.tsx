import { Link } from 'react-router-dom';
import type { ProfileSummary } from '../../services/profileService';

interface Props {
  profile: ProfileSummary;
  onDelete: (id: string) => void;
  onGenerate: (id: string) => void;
  generating?: boolean;
}

export function ProfileCard({ profile, onDelete, onGenerate, generating }: Props) {
  const updated = new Date(profile.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col gap-3 hover:border-gray-700 transition-colors">
      <div className="flex-1">
        <h3 className="text-sm font-semibold text-gray-100 truncate">{profile.name}</h3>
        {profile.description && (
          <p className="mt-0.5 text-xs text-gray-500 truncate">
            <span className="text-gray-700">Client: </span>{profile.description}
          </p>
        )}
        <p className="mt-2 text-xs text-gray-600">Updated {updated}</p>
      </div>
      <div className="flex gap-2">
        <Link
          to={`/app/profiles/${profile.id}`}
          className="flex-1 text-center px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-gray-100 transition-colors"
        >
          Edit
        </Link>
        <button
          onClick={() => onGenerate(profile.id)}
          disabled={generating}
          className="flex-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {generating ? 'Generating…' : 'Generate'}
        </button>
        <button
          onClick={() => {
            if (confirm(`Delete "${profile.name}"?`)) onDelete(profile.id);
          }}
          className="px-2.5 py-1.5 rounded-lg text-xs text-gray-600 hover:bg-gray-800 hover:text-red-400 transition-colors"
          aria-label="Delete profile"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
