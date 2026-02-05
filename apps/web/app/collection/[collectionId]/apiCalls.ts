import { Collection, CollectionVideosResponse } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Fetch collection metadata
 * GET /collection/:id
 */
export async function fetchCollection(token: string, collectionId: string): Promise<Collection> {
  const res = await fetch(`${baseUrl}/collections/${collectionId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch collection');
  }
  
  const data = await res.json();
  return data as Collection;

}

/**
 * Fetch all videos in a collection
 * GET /collection/:id/videos
 */
export async function fetchCollectionVideos(token: string, collectionId: string): Promise<CollectionVideosResponse> {
  const res = await fetch(`${baseUrl}/collections/${collectionId}/videos`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch videos');
  }
  
  const data = await res.json();
  return data as CollectionVideosResponse;


}