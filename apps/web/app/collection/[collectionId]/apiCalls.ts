import { Collection, CollectionVideosResponse } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Fetch collection metadata
 * GET /collection/:id
 */
export async function fetchCollection(collectionId: string): Promise<Collection> {
  // Fetched on the server too: never from Next's data cache (see app/(protected)/layout.tsx).
  const res = await fetch(`${baseUrl}/collections/${collectionId}`, {
    method: "GET",
    cache: 'no-store',
    headers: {
      "Content-Type": "application/json",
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
export async function fetchCollectionVideos(collectionId: string): Promise<CollectionVideosResponse> {
  const res = await fetch(`${baseUrl}/collections/${collectionId}/videos`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch videos');
  }
  
  const data = await res.json();
  return data as CollectionVideosResponse;


}