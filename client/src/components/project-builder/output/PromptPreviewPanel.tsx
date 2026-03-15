import type { CompileResult } from '../../../services/profileService';

interface PromptPreviewPanelProps {
  preview: CompileResult;
  generating: boolean;
  generateStep: string;
  onConfirm: () => void;
  onEdit: () => void;
}

export function PromptPreviewPanel({
  preview,
  generating,
  generateStep,
  onConfirm,
  onEdit,
}: PromptPreviewPanelProps) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-gray-200">Review before rendering</p>
          <p className="text-xs text-gray-500 mt-0.5">
            Confirm the prompt and wireframe below, then click Confirm & Render.
          </p>
        </div>
        {preview.aiEnhanced && (
          <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-medium bg-indigo-900/60 text-indigo-300 rounded border border-indigo-800/50">
            AI enhanced
          </span>
        )}
      </div>

      {/* Wireframe image */}
      {preview.wireframeUrl && (
        <div>
          <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1.5">
            Wireframe
          </p>
          <div className="rounded-xl overflow-hidden border border-gray-700">
            <img
              src={preview.wireframeUrl}
              alt="Wireframe reference"
              className="w-full object-cover max-h-52"
            />
          </div>
        </div>
      )}

      {/* Compiled prompt */}
      <div>
        <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1.5">
          Generated Prompt
        </p>
        <div className="rounded-xl bg-gray-800/60 border border-gray-700 p-3 max-h-48 overflow-y-auto">
          <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">
            {preview.compiledPrompt}
          </p>
        </div>
      </div>

      {/* Negative prompt (if any) */}
      {preview.negativePrompt && (
        <div>
          <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1.5">
            Negative Prompt
          </p>
          <div className="rounded-xl bg-gray-800/40 border border-gray-700/60 p-3">
            <p className="text-xs text-gray-500 leading-relaxed">
              {preview.negativePrompt}
            </p>
          </div>
        </div>
      )}

      {/* Warnings */}
      {preview.warnings.length > 0 && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-amber-900/20 border border-amber-800/40 text-xs text-amber-300">
          <svg className="w-3.5 h-3.5 shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <span>{preview.warnings.join(' · ')}</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onEdit}
          disabled={generating}
          className="flex-1 py-2.5 text-sm font-medium text-gray-400 rounded-xl border border-gray-700 hover:border-gray-600 hover:text-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={generating}
          className="flex-[2] py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-500 active:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {generating ? (
            <>
              <svg className="w-4 h-4 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="truncate">{generateStep || 'Rendering…'}</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Confirm &amp; Render
            </>
          )}
        </button>
      </div>
    </div>
  );
}
