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
  token: string,
  type: string,
  videoId?: string
): Promise<ActiveTasksResponse> {
  const params = new URLSearchParams({ type });
  if (videoId) params.set('videoId', videoId);

  const res = await fetch(`${baseUrl}/generation-tasks/active?${params}`, {
    headers: { "Authorization": `Bearer ${token}` },
  });

  if (!res.ok) return { tasks: [] };
  return res.json();
}
