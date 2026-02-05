import { Reading, ReadingsResponse } from './types';


const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Fetch all readings for a specific video
 */
export async function fetchReadings(videoId: string, token: string): Promise<ReadingsResponse> {
  
  const res = await fetch(`${baseUrl}/videos/${videoId}/readings`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch readings');
  }
  
  const data = await res.json();
  return data as ReadingsResponse;
  

}

/**
 * Update reading completion status
 */
export async function updateReadingStatus(
  videoId: string,
  readingId: number,
  completed: boolean,
  token: string
): Promise<Reading> {
  
  const res = await fetch(
    `${baseUrl}/videos/${videoId}/readings/${readingId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ completed }),
    }
  );
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update reading status');
  }
  
  const data = await res.json();
  return data as Reading;
  

}

/**
 * Generate AI-recommended readings for a video
 */
export async function generateReadings(videoId: string, token: string): Promise<ReadingsResponse> {
  
  const res = await fetch(
    `${baseUrl}/videos/${videoId}/readings/generate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
    }
  );
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to generate readings');
  }
  
  const data = await res.json();
  return data as ReadingsResponse;
  
}