import { Breakdown } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Fetch breakdown data for a specific video
 */
export async function fetchBreakdown(token: string, videoId: string): Promise<Breakdown | null> {
  const res = await fetch(`${baseUrl}/videos/${videoId}/breakdown`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (res.status === 404) {
    return null; // No breakdown exists yet
  }
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || errorData.message || 'Failed to fetch breakdown');
  }
  
  const data = await res.json();
  return data as Breakdown;
}

/**
 * Generate a new breakdown for a video
 */
export async function generateBreakdown(token: string, videoId: string): Promise<Breakdown> {
  const res = await fetch(`${baseUrl}/videos/${videoId}/breakdown/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || errorData.message || 'Failed to generate breakdown');
  }
  
  const data = await res.json();
  return data as Breakdown;
}

/**
 * Fetch or generate detailed explanation for a specific subtopic using subtopic ID
 * First request: ~3-5 seconds (generates and caches)
 * Subsequent requests: Instant (returns cached)
 */
export async function fetchSubtopicDetails(
  token: string,
  videoId: string,
  subtopicId: string
): Promise<{ details: string }> {
  const res = await fetch(
    `${baseUrl}/videos/${videoId}/breakdown/subtopics/${subtopicId}/details`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
    }
  );
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || errorData.message || 'Failed to fetch subtopic details');
  }
  
  const data = await res.json();
  return { details: data.details };
}