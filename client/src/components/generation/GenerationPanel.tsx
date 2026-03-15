import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { profileService, type GenerateResult, type TargetModel } from '../../services/profileService';

// ─── Constants ────────────────────────────────────────────────────────────────

// Progressive step labels shown while the request is in flight.
// Timed to roughly match the real pipeline stages.
const STEPS: [number, string][] = [
  [0,      'Preparing…'],
  [1500,   'Compiling prompt with Gemini…'],
  [7000,   'Generating image with Imagen…'],
  [25000,  'Almost there…'],
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), resetMs);
    });
  }, [resetMs]);
  return { copied, copy };
}

function fmtDuration(ms: number | null): string {
  if (ms == null) return '';
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function WarningList({ warnings }: { warnings: string[] }) {
  const [open, setOpen] = useState(false);
  if (!warnings.length) return null;
  return (
    <div className="rounded-lg border border-amber-800/60 bg-amber-900/20 px-3 py-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full text-xs text-amber-400 font-medium"
      >
        <span className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          {warnings.length} warning{warnings.length > 1 ? 's' : ''}
        </span>
        <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <ul className="mt-2 space-y-1">
          {warnings.map((w, i) => (
            <li key={i} className="text-xs text-amber-300/80 leading-relaxed">• {w}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PromptBlock({
  label,
  text,
  defaultOpen = false,
}: {
  label: string;
  text: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { copied, copy } = useCopyToClipboard();

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900/60">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full px-3 py-2 text-xs font-medium text-gray-400 hover:text-gray-300 transition-colors"
      >
        <span>{label}</span>
        <svg className={`w-3 h-3 transition-transform shrink-0 ml-2 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-3 pb-3">
          <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{text}</p>
          <button
            onClick={() => copy(text)}
            className="mt-2 flex items-center gap-1 text-xs text-gray-600 hover:text-indigo-400 transition-colors"
          >
            {copied ? (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  profileId: string | undefined;
}

export function GenerationPanel({ profileId }: Props) {
  const model: TargetModel = 'imagen-4-fast';
  const [scene, setScene]   = useState('');
  const [mood, setMood]     = useState('');

  const [generating, setGenerating] = useState(false);
  const [step, setStep]             = useState('');
  const [result, setResult]         = useState<GenerateResult | null>(null);
  const [error, setError]           = useState<{ message: string; isContentFilter: boolean } | null>(null);

  // Advance the step label on a timer while generating
  useEffect(() => {
    if (!generating) { setStep(''); return; }
    const timers = STEPS.map(([delay, label]) => setTimeout(() => setStep(label), delay));
    return () => timers.forEach(clearTimeout);
  }, [generating]);

  const handleGenerate = async () => {
    if (!profileId) return;
    setGenerating(true);
    setResult(null);
    setError(null);

    try {
      const res = await profileService.generate(profileId, {
        targetModel: model,
        sceneInput: {
          scene: scene.trim() || undefined,
          mood:  mood.trim()  || undefined,
        },
      });
      setResult(res);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Generation failed';
      // The backend sends a clear "content policy" message for 422 responses
      const isContentFilter = message.toLowerCase().includes('content policy');
      setError({ message, isContentFilter });
    } finally {
      setGenerating(false);
    }
  };

  const isDisabled = !profileId || generating;

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="w-80 shrink-0 border-l border-gray-800 bg-gray-900/40 flex flex-col overflow-y-auto">

      {/* ── Header ── */}
      <div className="px-5 pt-5 pb-4 border-b border-gray-800">
        <h2 className="text-sm font-semibold text-gray-200">Generate Image</h2>
        <p className="text-xs text-gray-600 mt-0.5">Imagen 4 Fast · powered by Gemini</p>
      </div>

      <div className="flex-1 flex flex-col gap-4 p-5">

        {/* ── Unsaved profile notice ── */}
        {!profileId && (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-xs text-gray-400">
            <svg className="w-4 h-4 shrink-0 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Save the profile to enable generation
          </div>
        )}

        {/* ── Scene overrides ── */}
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Scene
              <span className="ml-1 font-normal text-gray-600">optional</span>
            </label>
            <textarea
              rows={2}
              value={scene}
              onChange={(e) => setScene(e.target.value)}
              placeholder="e.g. at dusk in a rainstorm, neon reflections…"
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none transition-colors leading-relaxed"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Mood
              <span className="ml-1 font-normal text-gray-600">optional</span>
            </label>
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="e.g. tense, melancholy, epic"
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* ── Generate button ── */}
        <button
          onClick={handleGenerate}
          disabled={isDisabled}
          className="w-full py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-500 active:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {generating ? (
            <>
              <svg className="w-4 h-4 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="truncate">{step || 'Preparing…'}</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {result ? 'Regenerate' : 'Generate'}
            </>
          )}
        </button>

        {/* ── Error display ── */}
        {error && (
          <div className={[
            'flex gap-2.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed',
            error.isContentFilter
              ? 'border-amber-800/60 bg-amber-900/20 text-amber-300'
              : 'border-red-800/60 bg-red-900/20 text-red-300',
          ].join(' ')}>
            <svg className="w-4 h-4 shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {error.isContentFilter ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              )}
            </svg>
            {error.message}
          </div>
        )}

        {/* ── Result ── */}
        {result && !generating && (
          <div className="space-y-3">

            {/* Image */}
            <div className="rounded-xl overflow-hidden border border-gray-700 bg-gray-800">
              {result.imageUrl ? (
                <img
                  src={result.imageUrl}
                  alt="Generated image"
                  className="w-full block"
                />
              ) : (
                <div className="aspect-square flex items-center justify-center">
                  <p className="text-xs text-gray-600">No image returned</p>
                </div>
              )}
            </div>

            {/* Metadata chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {result.aiEnhanced ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-900/40 border border-indigo-700/50 text-xs text-indigo-300">
                  <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  AI enhanced
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-xs text-gray-500">
                  Template prompt
                </span>
              )}
              {result.durationMs != null && (
                <span className="px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-xs text-gray-500">
                  {fmtDuration(result.durationMs)}
                </span>
              )}
            </div>

            {/* Warnings */}
            <WarningList warnings={result.warnings ?? []} />

            {/* Optimized prompt (AI-enhanced) */}
            {result.compiledPrompt && (
              <PromptBlock
                label="Optimized Prompt"
                text={result.compiledPrompt}
                defaultOpen
              />
            )}

            {/* Template prompt (before AI) — only show if different */}
            {result.assembledPrompt &&
              result.assembledPrompt !== result.compiledPrompt && (
              <PromptBlock
                label="Template Prompt"
                text={result.assembledPrompt}
              />
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-0.5">
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="flex-1 py-2 rounded-lg border border-gray-700 bg-gray-800/60 text-xs font-medium text-gray-300 hover:bg-gray-700 hover:text-gray-100 transition-colors disabled:opacity-40"
              >
                Regenerate
              </button>
              <Link
                to="/app/gallery"
                className="flex-1 py-2 rounded-lg border border-gray-700 bg-gray-800/60 text-xs font-medium text-gray-300 hover:bg-gray-700 hover:text-gray-100 transition-colors text-center"
              >
                Gallery →
              </Link>
            </div>
          </div>
        )}

        {/* ── Empty state ── */}
        {!result && !generating && !error && profileId && (
          <div className="flex flex-col items-center justify-center flex-1 text-center py-6 select-none">
            <div className="w-12 h-12 rounded-full bg-gray-800/80 flex items-center justify-center mb-3">
              <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed max-w-[180px]">
              Add a scene or mood above, then click Generate
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
