import { useState } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:3000';

export function useFileUpload() {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploadFile = async (file: File): Promise<string> => {
    setUploading(true);
    setUploadError(null);

    try {
      const token = localStorage.getItem('authToken');
      const ext = file.name.split('.').pop() ?? 'png';

      // 1. Get presigned URL
      const res = await fetch(`${API_BASE}/uploads/presigned-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ fileType: file.type || `image/${ext}`, folder: 'wireframes' }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to get upload URL');
      }

      const { presignedUrl, publicUrl } = await res.json();

      // 2. Upload directly to S3
      const uploadRes = await fetch(presignedUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type || `image/${ext}` },
      });

      if (!uploadRes.ok) throw new Error('File upload to S3 failed');

      return publicUrl as string;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Upload failed';
      setUploadError(msg);
      throw e;
    } finally {
      setUploading(false);
    }
  };

  return { uploading, uploadError, uploadFile };
}
