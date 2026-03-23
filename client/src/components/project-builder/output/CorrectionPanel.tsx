import { useState, useRef, useEffect, useCallback } from 'react';
import type { GenerationJob } from '../../../services/profileService';
import { correctJob } from '../../../services/profileService';

interface CorrectionPanelProps {
  jobId: string;
  imageUrl: string;
  profileId: string;
  onCorrectionComplete: (newJob: GenerationJob) => void;
  onClose: () => void;
}

type Tool = 'brush' | 'erase';

export function CorrectionPanel({
  jobId,
  imageUrl,
  onCorrectionComplete,
  onClose,
}: CorrectionPanelProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawing = useRef(false);

  const [tool, setTool] = useState<Tool>('brush');
  const [brushSize, setBrushSize] = useState(28);
  const [strength, setStrength] = useState(72);
  const [hasMask, setHasMask] = useState(false);
  const [referenceBase64, setReferenceBase64] = useState<string | null>(null);
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // ── Canvas setup ──────────────────────────────────────────────────────────────

  const syncCanvasSize = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    canvas.width = img.naturalWidth || img.offsetWidth;
    canvas.height = img.naturalHeight || img.offsetHeight;
  }, []);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    if (img.complete) {
      syncCanvasSize();
    } else {
      img.addEventListener('load', syncCanvasSize, { once: true });
    }
    window.addEventListener('resize', syncCanvasSize);
    return () => window.removeEventListener('resize', syncCanvasSize);
  }, [syncCanvasSize]);

  // ── Drawing helpers ───────────────────────────────────────────────────────────

  function getCanvasPos(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function drawAt(x: number, y: number) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    if (tool === 'brush') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255, 90, 30, 0.45)';
    } else {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    }
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasMask(true);
  }

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawing.current = true;
    const { x, y } = getCanvasPos(e);
    drawAt(x, y);
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const { x, y } = getCanvasPos(e);
    drawAt(x, y);
  };

  const onMouseUp = () => {
    isDrawing.current = false;
  };

  // ── Export mask as base64 ─────────────────────────────────────────────────────

  function exportMask(): string {
    const canvas = canvasRef.current!;
    const dataUrl = canvas.toDataURL('image/png');
    return dataUrl.replace(/^data:image\/png;base64,/, '');
  }

  // ── Reference image upload ────────────────────────────────────────────────────

  const handleReferenceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Strip data URL prefix — server expects raw base64
      setReferenceBase64(result.replace(/^data:image\/[^;]+;base64,/, ''));
      setReferenceFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  // ── Submit ────────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    setValidationError(null);
    setSubmitError(null);

    if (!hasMask) {
      setValidationError('Paint a mask over the area you want to correct before submitting.');
      return;
    }
    if (!instruction.trim()) {
      setValidationError('Please describe what should replace the painted area.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newJob = await correctJob(jobId, {
        mask_image:       exportMask(),
        instruction:      instruction.trim(),
        ...(referenceBase64 ? { reference_image: referenceBase64 } : {}),
        strength,
      });
      onCorrectionComplete(newJob);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Correction failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-700 bg-gray-900/60 overflow-hidden mt-3">
      {/* Canvas area */}
      <div ref={containerRef} className="relative select-none">
        <img
          ref={imgRef}
          src={imageUrl}
          alt="Base render"
          className="w-full block"
          draggable={false}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full cursor-crosshair"
          style={{ touchAction: 'none' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        />
      </div>

      {/* Controls */}
      <div className="p-4 space-y-3 border-t border-gray-800">
        {/* Tool toggle */}
        <div className="flex gap-2">
          {(['brush', 'erase'] as Tool[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTool(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors capitalize ${
                tool === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:text-gray-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Brush size */}
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            Brush size — {brushSize}px
          </label>
          <input
            type="range"
            min={10}
            max={60}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full accent-indigo-500"
          />
        </div>

        {/* Inpaint strength */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600">Less change</span>
            <span className="text-xs text-gray-400">Strength — {strength}%</span>
            <span className="text-xs text-gray-600">More change</span>
          </div>
          <input
            type="range"
            min={40}
            max={95}
            step={1}
            value={strength}
            onChange={(e) => setStrength(Number(e.target.value))}
            className="w-full accent-indigo-500"
          />
        </div>

        {/* Reference image */}
        <div>
          {referenceFileName ? (
            <div className="flex items-center justify-between text-xs text-gray-400 bg-gray-800 rounded-lg px-3 py-2">
              <span className="truncate">{referenceFileName}</span>
              <button
                type="button"
                onClick={() => { setReferenceBase64(null); setReferenceFileName(null); }}
                className="ml-2 text-gray-500 hover:text-red-400 transition-colors flex-shrink-0"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-indigo-400 transition-colors cursor-pointer">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add reference image (optional)
              <input type="file" accept="image/*" className="hidden" onChange={handleReferenceFile} />
            </label>
          )}
        </div>

        {/* Instruction */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">
            Instruction
          </label>
          <input
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Describe what should replace the painted area"
            disabled={isSubmitting}
            className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50"
          />
        </div>

        {/* Errors */}
        {(validationError || submitError) && (
          <p className="text-xs text-red-400">
            {validationError || submitError}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 px-3 py-2 bg-gray-800 text-gray-300 text-xs font-medium rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex-1 px-3 py-2 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-500 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Applying…
              </>
            ) : (
              'Apply correction'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
