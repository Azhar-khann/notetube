import { DEMO_MODE } from '@/lib/demo';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

export interface GenerationTask {
  id: string;
  type: string;
  videoId: string | null;
  currentStep: string | null;
  status: 'processing' | 'completed' | 'error';
  result: Record<string, unknown> | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveTasksResponse {
  tasks: GenerationTask[];
}

/**
 * Fetch active generation tasks for the current user
 * Used for polling to detect in-progress or recently completed tasks
 */
export async function fetchActiveTasks(
  type: string,
  videoId?: string
): Promise<ActiveTasksResponse> {
  // Nothing is ever generated in the read-only demo (and this GET also expires stale tasks).
  if (DEMO_MODE) return { tasks: [] };
  const params = new URLSearchParams({ type });
  if (videoId) params.set('videoId', videoId);

  const res = await fetch(`${baseUrl}/generation-tasks/active?${params}`);

  if (!res.ok) return { tasks: [] };
  return res.json();
}
