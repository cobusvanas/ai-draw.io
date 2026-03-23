import { useState, useEffect } from 'react';
import type { StyleProfile } from '../../../services/profileService';
import { analyseMoodboard, profileService } from '../../../services/profileService';
import { useFileUpload } from '../hooks/useFileUpload';

interface StyleProfileSectionProps {
  profileId: string;
  existingStyleProfile?: StyleProfile;
  onProfileSaved: (profile: StyleProfile) => void;
}

function recomputeFragment(p: Omit<StyleProfile, 'seed' | 'raw_prompt_fragment'>): string {
  return `${p.furniture_style}. ${p.material_palette}. ${p.colour_range}. ${p.spatial_density} spatial arrangement.`;
}

export function StyleProfileSection({
  profileId,
  existingStyleProfile,
  onProfileSaved,
}: StyleProfileSectionProps) {
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [draftProfile, setDraftProfile] = useState<StyleProfile | null>(
    existingStyleProfile ?? null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { uploadFile } = useFileUpload();

  // Sync existingStyleProfile changes (e.g. after page reload)
  useEffect(() => {
    if (existingStyleProfile && !draftProfile) {
      setDraftProfile(existingStyleProfile);
    }
  }, [existingStyleProfile, draftProfile]);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadError(null);

    const newUrls: string[] = [...uploadedUrls];
    for (let i = 0; i < files.length; i++) {
      if (newUrls.length >= 10) break;
      const idx = newUrls.length;
      setUploadingIndex(idx);
      try {
        const url = await uploadFile(files[i]);
        newUrls.push(url);
        setUploadedUrls([...newUrls]);
      } catch {
        setUploadError(`Failed to upload ${files[i].name}`);
        break;
      }
    }
    setUploadingIndex(null);
    // Reset input so the same files can be re-selected if needed
    e.target.value = '';
  };

  const removeImage = (idx: number) => {
    setUploadedUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAnalyse = async () => {
    setIsAnalysing(true);
    setAnalysisError(null);
    try {
      const profile = await analyseMoodboard(profileId, uploadedUrls);
      setDraftProfile(profile);
    } catch (e) {
      setAnalysisError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setIsAnalysing(false);
    }
  };

  const updateDraft = (updates: Partial<Omit<StyleProfile, 'seed' | 'raw_prompt_fragment'>>) => {
    if (!draftProfile) return;
    const updated = { ...draftProfile, ...updates };
    updated.raw_prompt_fragment = recomputeFragment(updated);
    setDraftProfile(updated);
  };

  const handleSave = async () => {
    if (!draftProfile) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await profileService.update(profileId, {
        fields: { styleProfile: draftProfile },
      });
      onProfileSaved(draftProfile);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const hasProfile = !!existingStyleProfile;

  return (
    <div className="space-y-4">
      {/* Header with optional badge */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-gray-400">Upload mood board images</span>
        {hasProfile && (
          <span className="px-1.5 py-0.5 text-xs bg-green-900/60 text-green-300 border border-green-800/50 rounded-full">
            Profile active
          </span>
        )}
      </div>

      {/* Image upload grid */}
      <div>
        <div className="grid grid-cols-3 gap-2 mb-2">
          {uploadedUrls.map((url, idx) => (
            <div key={idx} className="relative rounded-lg overflow-hidden border border-gray-700 group aspect-square">
              <img src={url} alt={`Mood board ${idx + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-gray-900/80 text-gray-300 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs hover:text-white"
              >
                ×
              </button>
            </div>
          ))}

          {uploadingIndex !== null && (
            <div className="rounded-lg border border-indigo-700 bg-indigo-950/20 flex items-center justify-center aspect-square">
              <svg className="w-5 h-5 text-indigo-400 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}
        </div>

        {uploadedUrls.length < 10 && uploadingIndex === null && (
          <label className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-indigo-400 transition-colors cursor-pointer">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add images {uploadedUrls.length > 0 && `(${uploadedUrls.length}/10)`}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFilesSelected}
            />
          </label>
        )}

        {uploadError && (
          <p className="text-xs text-red-400 mt-1">{uploadError}</p>
        )}

        <p className="text-xs text-gray-600 mt-1">
          Upload 3–10 mood board images to generate a style profile
        </p>
      </div>

      {/* Analyse button */}
      <button
        type="button"
        onClick={handleAnalyse}
        disabled={uploadedUrls.length < 3 || isAnalysing}
        className="w-full px-3 py-2 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isAnalysing ? (
          <>
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Analysing…
          </>
        ) : (
          'Analyse mood board'
        )}
      </button>

      {analysisError && (
        <p className="text-xs text-red-400">{analysisError}</p>
      )}

      {/* Profile result card */}
      {draftProfile && (
        <div className="rounded-xl border border-gray-700 bg-gray-900/40 p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Furniture style
              </label>
              <input
                type="text"
                value={draftProfile.furniture_style}
                onChange={(e) => updateDraft({ furniture_style: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Material palette
              </label>
              <input
                type="text"
                value={draftProfile.material_palette}
                onChange={(e) => updateDraft({ material_palette: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Colour range
              </label>
              <input
                type="text"
                value={draftProfile.colour_range}
                onChange={(e) => updateDraft({ colour_range: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Spatial density
              </label>
              <select
                value={draftProfile.spatial_density}
                onChange={(e) =>
                  updateDraft({
                    spatial_density: e.target.value as 'sparse' | 'moderate' | 'layered',
                  })
                }
                className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="sparse">Sparse</option>
                <option value="moderate">Moderate</option>
                <option value="layered">Layered</option>
              </select>
            </div>
          </div>

          {/* Reactive prompt fragment preview */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Prompt fragment (auto-generated)
            </label>
            <p className="text-xs text-gray-500 bg-gray-900/60 border border-gray-800 rounded-lg px-2.5 py-2 leading-relaxed">
              {draftProfile.raw_prompt_fragment}
            </p>
          </div>

          {saveError && (
            <p className="text-xs text-red-400">{saveError}</p>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="w-full px-3 py-2 bg-green-700 text-white text-xs font-medium rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving…
              </>
            ) : (
              'Save profile to project'
            )}
          </button>
        </div>
      )}
    </div>
  );
}
