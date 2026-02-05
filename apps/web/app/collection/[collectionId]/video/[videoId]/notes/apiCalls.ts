import { NotesResponse, SaveNotesRequest, SaveNotesResponse } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;


/**
 * Fetch notes and video data for a specific video
 */
export async function fetchNotes(videoId: string, token: string): Promise<NotesResponse> {
  
  const res = await fetch(`${baseUrl}/videos/${videoId}/notes`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch notes');
  }
  
  const data = await res.json();
  return data as NotesResponse;
  

}

/**
 * Save notes for a specific video (auto-save)
 */
export async function saveNotes(
  videoId: string,
  data: SaveNotesRequest,
  token: string
): Promise<SaveNotesResponse> {
  
  const res = await fetch(`${baseUrl}/videos/${videoId}/notes`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to save notes');
  }
  
  const responseData = await res.json();
  return responseData as SaveNotesResponse;
  
}