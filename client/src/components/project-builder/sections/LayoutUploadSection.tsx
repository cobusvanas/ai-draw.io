import { useRef } from 'react';
import { useFileUpload } from '../hooks/useFileUpload';

interface LayoutUploadSectionProps {
  wireframeUrl: string | null;
  depthMapUrl: string | null;
  onWireframeChange: (url: string | null) => void;
  onDepthMapChange: (url: string | null) => void;
}

function UploadZone({
  label,
  hint,
  url,
  uploading,
  uploadError,
  onFileSelect,
  onRemove,
}: {
  label: string;
  hint: string;
  url: string | null;
  uploading: boolean;
  uploadError: string | null;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) onFileSelect(file);
  };

  if (url) {
    return (
      <div className="relative rounded-xl overflow-hidden border border-gray-700 group">
        <img src={url} alt={label} className="w-full object-cover max-h-48" />
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button
            type="button"
            onClick={onRemove}
            className="px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-500 transition-colors"
          >
            Remove
          </button>
        </div>
        <div className="absolute top-2 left-2">
          <span className="px-1.5 py-0.5 text-xs bg-gray-900/80 text-gray-300 rounded">
            {label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
        }}
      />
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center gap-2 transition-all ${
          uploading
            ? 'border-indigo-700 bg-indigo-950/20 cursor-wait'
            : 'border-gray-700 hover:border-indigo-600 hover:bg-indigo-950/10 cursor-pointer'
        }`}
      >
        {uploading ? (
          <svg className="w-6 h-6 text-indigo-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
        )}
        <div className="text-center">
          <p className="text-xs font-medium text-gray-400">{uploading ? 'Uploading…' : label}</p>
          <p className="text-xs text-gray-600 mt-0.5">{hint}</p>
        </div>
      </div>
      {uploadError && (
        <p className="text-xs text-red-400 mt-1">{uploadError}</p>
      )}
    </div>
  );
}

export function LayoutUploadSection({
  wireframeUrl,
  depthMapUrl,
  onWireframeChange,
  onDepthMapChange,
}: LayoutUploadSectionProps) {
  const wireframeUpload = useFileUpload();
  const depthMapUpload = useFileUpload();

  const handleWireframeFile = async (file: File) => {
    try {
      const url = await wireframeUpload.uploadFile(file);
      onWireframeChange(url);
    } catch {
      // uploadError already set in hook
    }
  };

  const handleDepthMapFile = async (file: File) => {
    try {
      const url = await depthMapUpload.uploadFile(file);
      onDepthMapChange(url);
    } catch {
      // uploadError already set in hook
    }
  };

  return (
    <div className="space-y-3">
      <UploadZone
        label="Wireframe / Floor Plan"
        hint="Required · defines the camera angle and composition · PNG, JPG, PDF"
        url={wireframeUrl}
        uploading={wireframeUpload.uploading}
        uploadError={wireframeUpload.uploadError}
        onFileSelect={handleWireframeFile}
        onRemove={() => onWireframeChange(null)}
      />

      {!depthMapUrl ? (
        <button
          type="button"
          onClick={() => {
            // trigger depth map upload zone — we'll just swap to showing it
          }}
          className="text-xs text-gray-600 hover:text-indigo-400 transition-colors flex items-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add depth map (optional)
        </button>
      ) : (
        <UploadZone
          label="Depth Map"
          hint="Optional · improves spatial accuracy"
          url={depthMapUrl}
          uploading={depthMapUpload.uploading}
          uploadError={depthMapUpload.uploadError}
          onFileSelect={handleDepthMapFile}
          onRemove={() => onDepthMapChange(null)}
        />
      )}
    </div>
  );
}
