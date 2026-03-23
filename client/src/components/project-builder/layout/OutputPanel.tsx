import { useEffect, useState } from 'react';
import { profileService, type GenerateResult, type CompileResult, type GenerationJob } from '../../../services/profileService';
import { RenderOutput } from '../output/RenderOutput';
import { CorrectionPanel } from '../output/CorrectionPanel';
import { RenderPlanInspector } from '../output/RenderPlanInspector';
import { OutputActions } from '../output/OutputActions';
import { PromptPreviewPanel } from '../output/PromptPreviewPanel';

const COMPILE_STEPS: [number, string][] = [
  [0,     'Analysing layout…'],
  [3000,  'Assembling render plan…'],
  [8000,  'Synthesising prompt with Gemini…'],
];

const RENDER_STEPS: [number, string][] = [
  [0,     'Sending to Gemini 2.5 Flash…'],
  [5000,  'Generating interior render…'],
  [20000, 'Almost there…'],
];

interface OutputPanelProps {
  profileId: string | undefined;
  canGenerate: boolean;
  // Phase 1 — compile
  previewing: boolean;
  previewResult: CompileResult | null;
  previewError: string | null;
  previewStep: string;
  // Phase 2 — generate
  generating: boolean;
  generateStep: string;
  generateResult: GenerateResult | null;
  generateError: string | null;
  lockedSeed: number | null | undefined;
  onPreviewStart: () => void;
  onPreviewStep: (step: string) => void;
  onPreviewResult: (result: CompileResult) => void;
  onPreviewError: (msg: string) => void;
  onClearPreview: () => void;
  onGenerateStart: () => void;
  onGenerateStep: (step: string) => void;
  onGenerateResult: (result: GenerateResult) => void;
  onGenerateError: (msg: string) => void;
  onDuplicate: () => void;
}

export function OutputPanel({
  profileId,
  canGenerate,
  previewing,
  previewResult,
  previewError,
  previewStep,
  generating,
  generateStep,
  generateResult,
  generateError,
  lockedSeed,
  onPreviewStart,
  onPreviewStep,
  onPreviewResult,
  onPreviewError,
  onClearPreview,
  onGenerateStart,
  onGenerateStep,
  onGenerateResult,
  onGenerateError,
  onDuplicate,
}: OutputPanelProps) {
  // Advance step labels while compiling (phase 1)
  useEffect(() => {
    if (!previewing) { onPreviewStep(''); return; }
    const timers = COMPILE_STEPS.map(([delay, label]) =>
      setTimeout(() => onPreviewStep(label), delay)
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewing]);

  // Advance step labels while rendering (phase 2)
  useEffect(() => {
    if (!generating) { onGenerateStep(''); return; }
    const timers = RENDER_STEPS.map(([delay, label]) =>
      setTimeout(() => onGenerateStep(label), delay)
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generating]);

  const handlePreview = async () => {
    if (!profileId) return;
    onPreviewStart();
    try {
      const res = await profileService.compile(profileId);
      onPreviewResult(res);
    } catch (e) {
      onPreviewError(e instanceof Error ? e.message : 'Failed to compile prompt');
    }
  };

  const handleGenerate = async () => {
    if (!profileId) return;
    onGenerateStart();
    try {
      const res = await profileService.generate(profileId, {
        // Pass the confirmed prompt data so the server skips re-orchestration
        previewData: previewResult
          ? {
              compiledPrompt:  previewResult.compiledPrompt,
              assembledPrompt: previewResult.assembledPrompt,
              negativePrompt:  previewResult.negativePrompt,
              aspectRatio:     previewResult.aspectRatio,
              renderPlan:      previewResult.renderPlan,
              aiEnhanced:      previewResult.aiEnhanced,
              warnings:        previewResult.warnings,
            }
          : undefined,
      });
      onGenerateResult(res);
    } catch (e) {
      onGenerateError(e instanceof Error ? e.message : 'Generation failed');
    }
  };

  const handleRegenerate = async () => {
    onClearPreview();
    await handlePreview();
  };

  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctedJob, setCorrectedJob] = useState<GenerationJob | null>(null);

  const handleCorrectionComplete = (newJob: GenerationJob) => {
    setCorrectedJob(newJob);
    setCorrectionOpen(false);
  };

  // Derive the effective result: use corrected job's imageUrl if available
  const effectiveResult: GenerateResult | null = generateResult
    ? correctedJob
      ? { ...generateResult, imageUrl: correctedJob.imageUrl, jobId: correctedJob.id }
      : generateResult
    : null;

  const isContentFilter = generateError?.toLowerCase().includes('content policy');
  const hasSeed = generateResult?.seed != null;

  // Which phase are we in?
  const isIdle    = !previewing && !previewResult && !generateResult;
  const isPreview = previewResult && !generateResult;

  return (
    <div className="flex flex-col h-full bg-gray-900/30">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-gray-800">
        <h2 className="text-sm font-semibold text-gray-200">Render Output</h2>
        <p className="text-xs text-gray-600 mt-0.5">Gemini 2.5 Flash · image generation</p>
      </div>

      <div className="flex-1 flex flex-col gap-4 p-5 overflow-y-auto">

        {/* Unsaved notice */}
        {!profileId && (
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-xs text-gray-400">
            <svg className="w-4 h-4 shrink-0 mt-px text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Save the project first to enable generation
          </div>
        )}

        {/* Missing required fields */}
        {profileId && !canGenerate && (
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-amber-900/20 border border-amber-800/50 text-xs text-amber-300">
            <svg className="w-4 h-4 shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            Upload a wireframe and select a lighting preset to generate
          </div>
        )}

        {/* ── Phase 1: Preview Prompt button (idle or compiling) ── */}
        {!isPreview && !generateResult && (
          <button
            onClick={handlePreview}
            disabled={!canGenerate || previewing || generating}
            className="w-full py-3 bg-gray-700 text-white text-sm font-semibold rounded-xl hover:bg-gray-600 active:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {previewing ? (
              <>
                <svg className="w-4 h-4 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span className="truncate">{previewStep || 'Compiling…'}</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Preview Prompt
              </>
            )}
          </button>
        )}

        {/* Compile error */}
        {previewError && (
          <div className="flex gap-2.5 rounded-lg border border-red-800/60 bg-red-900/20 px-3 py-2.5 text-xs text-red-300 leading-relaxed">
            {previewError}
          </div>
        )}

        {/* ── Phase 2: Preview panel (prompt + wireframe + confirm button) ── */}
        {isPreview && (
          <PromptPreviewPanel
            preview={previewResult!}
            generating={generating}
            generateStep={generateStep}
            onConfirm={handleGenerate}
            onEdit={onClearPreview}
          />
        )}

        {/* Generate error */}
        {generateError && (
          <div className={`flex gap-2.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
            isContentFilter
              ? 'border-amber-800/60 bg-amber-900/20 text-amber-300'
              : 'border-red-800/60 bg-red-900/20 text-red-300'
          }`}>
            {generateError}
          </div>
        )}

        {/* ── Phase 3: Result ── */}
        {effectiveResult && !generating && (
          <div className="space-y-4">
            <RenderOutput result={effectiveResult} />

            {/* Correct element button + CorrectionPanel */}
            {effectiveResult.imageUrl && profileId && (
              <>
                {!correctionOpen && (
                  <button
                    type="button"
                    onClick={() => setCorrectionOpen(true)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-gray-400 text-xs font-medium rounded-lg hover:border-indigo-600 hover:text-indigo-300 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    Correct element
                  </button>
                )}
                {correctionOpen && (
                  <CorrectionPanel
                    jobId={correctedJob?.id ?? effectiveResult.jobId}
                    imageUrl={effectiveResult.imageUrl}
                    profileId={profileId}
                    onCorrectionComplete={handleCorrectionComplete}
                    onClose={() => setCorrectionOpen(false)}
                  />
                )}
              </>
            )}

            <RenderPlanInspector
              compiledPrompt={effectiveResult.compiledPrompt}
              assembledPrompt={effectiveResult.assembledPrompt}
              renderPlan={(effectiveResult as unknown as Record<string, unknown>).renderPlan as Record<string, unknown> | undefined}
            />

            <OutputActions
              onRegenerate={handleRegenerate}
              onDuplicate={onDuplicate}
              generating={generating || previewing}
              hasSeed={hasSeed}
              seedValue={effectiveResult.seed}
            />
          </div>
        )}

        {/* Empty state */}
        {isIdle && !previewing && !previewError && canGenerate && profileId && (
          <div className="flex flex-col items-center justify-center flex-1 text-center py-8 select-none">
            <div className="w-16 h-16 rounded-2xl bg-gray-800/60 flex items-center justify-center mb-4">
              <svg className="w-7 h-7 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-600">Ready to preview</p>
            <p className="text-xs text-gray-700 mt-1 max-w-44 leading-relaxed">
              Click Preview Prompt to review before rendering
            </p>
          </div>
        )}
      </div>

      {/* Locked seed indicator */}
      {lockedSeed != null && (
        <div className="px-5 py-3 border-t border-gray-800 flex items-center gap-2 text-xs text-gray-600">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Seed locked: {lockedSeed}
        </div>
      )}
    </div>
  );
}
