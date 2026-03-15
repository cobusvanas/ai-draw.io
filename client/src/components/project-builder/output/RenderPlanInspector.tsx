import { useState, useCallback } from 'react';

interface RenderPlanInspectorProps {
  compiledPrompt: string | null;
  assembledPrompt: string | null;
  renderPlan?: Record<string, unknown> | null;
}

function CollapsibleBlock({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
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
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}

function CopyableText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);
  return (
    <div>
      <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{text}</p>
      <button
        onClick={copy}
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
  );
}

export function RenderPlanInspector({ compiledPrompt, assembledPrompt, renderPlan }: RenderPlanInspectorProps) {
  return (
    <div className="space-y-2">
      {compiledPrompt && (
        <CollapsibleBlock label="Final Prompt">
          <CopyableText text={compiledPrompt} />
        </CollapsibleBlock>
      )}

      {assembledPrompt && assembledPrompt !== compiledPrompt && (
        <CollapsibleBlock label="Template Prompt">
          <CopyableText text={assembledPrompt} />
        </CollapsibleBlock>
      )}

      {renderPlan && (
        <CollapsibleBlock label="Render Plan JSON">
          <pre className="text-xs text-gray-500 overflow-x-auto leading-relaxed">
            {JSON.stringify(renderPlan, null, 2)}
          </pre>
        </CollapsibleBlock>
      )}
    </div>
  );
}
