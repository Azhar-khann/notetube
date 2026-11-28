import {  CreateRoadmapRequest, CreateRoadmapResponse, RoadmapCard } from './types';



const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Fetch all saved roadmaps for the user
export async function fetchRoadmaps(token: string): Promise<RoadmapCard[]> {
  
  const res = await fetch(`${baseUrl}/roadmaps`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch roadmaps');
  }
  const data = await res.json();
  return data as RoadmapCard[];
  
}


// Create a new roadmap based on user prompt
export async function createRoadmap(token: string, data: CreateRoadmapRequest): Promise<CreateRoadmapResponse> {
  
  const res = await fetch(`${baseUrl}/roadmaps`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to create roadmap');
  }
  const responseData = await res.json();
  return responseData as CreateRoadmapResponse;
  

}



// Delete a roadmap
export async function deleteRoadmap(token: string, roadmapId: string): Promise<void> {
  
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete roadmap');
  }
  

}