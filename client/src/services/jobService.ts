const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function authedRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('authToken');
  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string>),
    },
  }).then(async (res) => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data as T;
  });
}

export type JobStatus = 'pending' | 'compiling' | 'generating' | 'completed' | 'failed';

export interface GenerationJob {
  id: string;
  profileId: string | null;
  profileName: string | null;
  status: JobStatus;
  imageUrl: string | null;
  compiledPrompt: string | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface GenerationJobDetail extends GenerationJob {
  userId: string;
  negativePrompt: string | null;
  imageKey: string | null;
  fieldsSnapshot: Record<string, unknown>;
  updatedAt: string;
}

export const jobService = {
  list: () => authedRequest<GenerationJob[]>('/jobs'),
  listByProfile: (profileId: string) => authedRequest<GenerationJob[]>(`/jobs?profileId=${profileId}`),
  get: (id: string) => authedRequest<GenerationJobDetail>(`/jobs/${id}`),
};
