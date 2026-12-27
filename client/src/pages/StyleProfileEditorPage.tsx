import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { styleProfileService, type StyleProfileRecord } from '../services/profileService';
import { useFileUpload } from '../components/project-builder/hooks/useFileUpload';

type SpatialDensity = 'sparse' | 'moderate' | 'layered';

function recomputeFragment(
  furnitureStyle: string,
  materialPalette: string,
  colourRange: string,
  spatialDensity: SpatialDensity,
): string {
  return `${furnitureStyle}. ${materialPalette}. ${colourRange}. ${spatialDensity} spatial arrangement.`;
}

export function StyleProfileEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const [profile, setProfile] = useState<StyleProfileRecord | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('Untitled Style Profile');
  const [furnitureStyle, setFurnitureStyle] = useState('');
  const [materialPalette, setMaterialPalette] = useState('');
  const [colourRange, setColourRange] = useState('');
  const [spatialDensity, setSpatialDensity] = useState<SpatialDensity>('moderate');
  const [seed, setSeed] = useState(0);

  const rawPromptFragment = recomputeFragment(furnitureStyle, materialPalette, colourRange, spatialDensity);

  const [moodboardUrls, setMoodboardUrls] = useState<string[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { uploadFile } = useFileUpload();

  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [isCreating, setIsCreating] = useState(false);
  const createdIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    styleProfileService.get(id)
      .then((data) => {
        setProfile(data);
        setName(data.name);
        setFurnitureStyle(data.furnitureStyle);
        setMaterialPalette(data.materialPalette);
        setColourRange(data.colourRange);
        setSpatialDensity(data.spatialDensity);
        setSeed(data.seed);
        setMoodboardUrls((data.moodboardUrls as string[]) ?? []);
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Failed to load style profile'))
      .finally(() => setLoading(false));
  }, [id]);

  const ensureRecord = async (): Promise<string> => {
    if (id) return id;
    if (createdIdRef.current) return createdIdRef.current;
    setIsCreating(true);
    try {
      const created = await styleProfileService.create(name);
      createdIdRef.current = created.id;
      setProfile(created);
      navigate(`/app/style-profiles/${created.id}`, { replace: true });
      return created.id;
    } finally {
      setIsCreating(false);
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadError(null);

    const newUrls = [...moodboardUrls];
    for (let i = 0; i < files.length; i++) {
      if (newUrls.length >= 10) break;
      const idx = newUrls.length;
      setUploadingIndex(idx);
      try {
        await ensureRecord();
        const url = await uploadFile(files[i]);
        newUrls.push(url);
        setMoodboardUrls([...newUrls]);
      } catch {
        setUploadError(`Failed to upload ${files[i].name}`);
        break;
      }
    }
    setUploadingIndex(null);
    e.target.value = '';
  };

  const removeImage = (idx: number) => {
    setMoodboardUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAnalyse = async () => {
    setIsAnalysing(true);
    setAnalysisError(null);
    try {
      const profileId = await ensureRecord();
      await styleProfileService.update(profileId, { moodboardUrls });
      const updated = await styleProfileService.analyse(profileId, moodboardUrls);
      setProfile(updated);
      setFurnitureStyle(updated.furnitureStyle);
      setMaterialPalette(updated.materialPalette);
      setColourRange(updated.colourRange);
      setSpatialDensity(updated.spatialDensity);
      setSeed(updated.seed);
      setMoodboardUrls((updated.moodboardUrls as string[]) ?? moodboardUrls);
    } catch (e) {
      setAnalysisError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setIsAnalysing(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const profileId = await ensureRecord();
      const updated = await styleProfileService.update(profileId, {
        name,
        furnitureStyle,
        materialPalette,
        colourRange,
        spatialDensity,
        seed,
        rawPromptFragment,
        moodboardUrls,
      });
      setProfile(updated);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-32 gap-3">
        <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-sm text-gray-600">Loading…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex items-center justify-center h-full py-20">
        <p className="text-sm text-red-400">{loadError}</p>
      </div>
    );
  }

  const hasAnalysis = !!(profile?.rawPromptFragment || furnitureStyle);
  const canAnalyse = moodboardUrls.length >= 3 && !isAnalysing;

  return (
    <div className="h-full flex flex-col">
      {/* Sticky header */}
      <div className="border-b border-white/[0.06] bg-gray-950/60 backdrop-blur-xl sticky top-0 z-10">
        <div className="px-6 py-3.5 flex items-center gap-4">
          <Link
            to="/app/style-profiles"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-200 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Style Profiles
          </Link>

          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-gray-100 placeholder-gray-600 focus:outline-none truncate"
              placeholder="Untitled Style Profile"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {hasAnalysis && (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-950/80 text-emerald-300 border border-emerald-700/40 rounded-full text-[10px] font-medium">
                <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Active
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving || isCreating}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all duration-150 disabled:opacity-50 shadow-lg shadow-indigo-900/30"
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* LEFT — Mood board */}
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-100">Mood Board</h2>
                <p className="text-xs text-gray-600 mt-0.5">Upload 3–10 reference images, then analyse</p>
              </div>

              {/* Image grid */}
              <div className="grid grid-cols-3 gap-2">
                {moodboardUrls.map((url, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-white/[0.07] group aspect-square">
                    <img src={url} alt={`Mood board ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-200" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      aria-label="Remove image"
                    >
                      <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600/90 text-white text-[11px] font-medium shadow-lg backdrop-blur-sm">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Remove
                      </span>
                    </button>
                  </div>
                ))}

                {uploadingIndex !== null && (
                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 flex items-center justify-center aspect-square">
                    <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                  </div>
                )}

                {moodboardUrls.length < 10 && uploadingIndex === null && (
                  <label className="rounded-xl border border-dashed border-white/10 hover:border-indigo-500/50 hover:bg-indigo-500/5 flex flex-col items-center justify-center gap-1.5 aspect-square cursor-pointer transition-all group">
                    <svg className="w-5 h-5 text-gray-700 group-hover:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="text-[10px] text-gray-700 group-hover:text-indigo-400 transition-colors font-medium">
                      {moodboardUrls.length === 0 ? 'Add images' : 'Add more'}
                    </span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleFilesSelected} />
                  </label>
                )}
              </div>

              {moodboardUrls.length > 0 && (
                <p className="text-[11px] text-gray-700 text-right">{moodboardUrls.length}/10 images</p>
              )}

              {uploadError && (
                <p className="text-xs text-red-400 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01" />
                  </svg>
                  {uploadError}
                </p>
              )}

              {/* Analyse button */}
              <button
                type="button"
                onClick={handleAnalyse}
                disabled={!canAnalyse}
                className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-medium rounded-xl transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/30"
              >
                {isAnalysing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Analysing with Gemini…
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    Analyse mood board
                  </>
                )}
              </button>

              {!canAnalyse && moodboardUrls.length < 3 && moodboardUrls.length > 0 && (
                <p className="text-xs text-gray-600 text-center">
                  Add {3 - moodboardUrls.length} more image{3 - moodboardUrls.length !== 1 ? 's' : ''} to enable analysis
                </p>
              )}

              {analysisError && (
                <p className="text-xs text-red-400 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01" />
                  </svg>
                  {analysisError}
                </p>
              )}
            </div>

            {/* RIGHT — Style fields */}
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-100">Style Definition</h2>
                <p className="text-xs text-gray-600 mt-0.5">Analysed automatically — edit to refine</p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Furniture style</label>
                  <input
                    type="text"
                    value={furnitureStyle}
                    onChange={(e) => setFurnitureStyle(e.target.value)}
                    placeholder="e.g. Low-profile Scandinavian forms, warm walnut"
                    className="w-full px-3 py-2.5 bg-gray-900/80 border border-white/[0.07] rounded-xl text-xs text-gray-200 placeholder-gray-700 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Material palette</label>
                  <input
                    type="text"
                    value={materialPalette}
                    onChange={(e) => setMaterialPalette(e.target.value)}
                    placeholder="e.g. Natural oak, raw linen, brushed brass, matte plaster"
                    className="w-full px-3 py-2.5 bg-gray-900/80 border border-white/[0.07] rounded-xl text-xs text-gray-200 placeholder-gray-700 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Colour range</label>
                  <input
                    type="text"
                    value={colourRange}
                    onChange={(e) => setColourRange(e.target.value)}
                    placeholder="e.g. Warm off-whites, sand, terracotta accent"
                    className="w-full px-3 py-2.5 bg-gray-900/80 border border-white/[0.07] rounded-xl text-xs text-gray-200 placeholder-gray-700 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Spatial density</label>
                  <select
                    value={spatialDensity}
                    onChange={(e) => setSpatialDensity(e.target.value as SpatialDensity)}
                    className="w-full px-3 py-2.5 bg-gray-900/80 border border-white/[0.07] rounded-xl text-xs text-gray-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
                  >
                    <option value="sparse">Sparse — minimal, open, breathing room</option>
                    <option value="moderate">Moderate — balanced, purposeful arrangement</option>
                    <option value="layered">Layered — rich, curated, full composition</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Render seed
                    <span className="ml-1.5 text-gray-700 font-normal">locks style consistency</span>
                  </label>
                  <input
                    type="number"
                    value={seed}
                    onChange={(e) => setSeed(Number(e.target.value))}
                    min={0}
                    max={99999}
                    className="w-full px-3 py-2.5 bg-gray-900/80 border border-white/[0.07] rounded-xl text-xs text-gray-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
              </div>

              {/* Prompt fragment preview */}
              {rawPromptFragment.trim().length > 3 && (
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/20 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-500/60 mb-2">
                    Prompt fragment — injected into every render
                  </p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {rawPromptFragment}
                  </p>
                </div>
              )}

              {saveError && (
                <p className="text-xs text-red-400 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01" />
                  </svg>
                  {saveError}
                </p>
              )}

              <button
                onClick={handleSave}
                disabled={isSaving || isCreating}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition-all duration-150 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/30"
              >
                {isSaving || isCreating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Save style profile'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
