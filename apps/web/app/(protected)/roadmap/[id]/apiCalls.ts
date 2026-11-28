import {
  Roadmap,
  Topic,
  VideoResource,
  UpdateTopicRequest,
  AddTopicRequest,
  AddResourceRequest,
  UpdateResourceRequest,
  ToggleResourceCompletionRequest,
  ToggleTopicCompletionRequest,
  UpdateRoadmapRequest
} from './types';


const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Fetch a single roadmap by ID
export async function fetchRoadmap(token: string, roadmapId: string): Promise<Roadmap> {
  // Mock data for now - uncomment below code when backend is ready
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch roadmap');
  }
  const data = await res.json();
  return data as Roadmap;
  
}

// Topic Management Functions

export async function updateTopic(
  token: string,
  roadmapId: string,
  topicId: string,
  data: UpdateTopicRequest
): Promise<Topic> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update topic');
  }
  return res.json();
}

export async function deleteTopic(
  token: string,
  roadmapId: string,
  topicId: string
): Promise<void> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete topic');
  }
}

export async function toggleTopicCompletion(
  token: string,
  roadmapId: string,
  topicId: string,
  data: ToggleTopicCompletionRequest
): Promise<{ completed: boolean; completedAt?: string }> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}/completion`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to toggle topic completion');
  }
  return res.json();
}

export async function addTopic(
  token: string,
  roadmapId: string,
  data: AddTopicRequest
): Promise<Topic> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add topic');
  }
  return res.json();
}

export async function reorderTopic(
  token: string,
  roadmapId: string,
  topicId: string,
  position: number
): Promise<Topic> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}/position`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ position }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to reorder topic');
  }
  return res.json();
}

// Resource Management Functions

export async function addResource(
  token: string,
  roadmapId: string,
  topicId: string,
  data: AddResourceRequest
): Promise<VideoResource> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}/resources`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add resource');
  }
  return res.json();
}

export async function updateResource(
  token: string,
  roadmapId: string,
  topicId: string,
  resourceId: string,
  data: UpdateResourceRequest
): Promise<VideoResource> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}/resources/${resourceId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update resource');
  }
  return res.json();
}

export async function deleteResource(
  token: string,
  roadmapId: string,
  topicId: string,
  resourceId: string
): Promise<void> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}/resources/${resourceId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete resource');
  }
}

export async function toggleResourceCompletion(
  token: string,
  roadmapId: string,
  topicId: string,
  resourceId: string,
  data: ToggleResourceCompletionRequest
): Promise<{ completed: boolean; completedAt?: string }> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}/topics/${topicId}/resources/${resourceId}/completion`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to toggle resource completion');
  }
  return res.json();
}

// Roadmap Management Functions

export async function updateRoadmap(
  token: string,
  roadmapId: string,
  data: UpdateRoadmapRequest
): Promise<Roadmap> {
  const res = await fetch(`${baseUrl}/roadmaps/${roadmapId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update roadmap');
  }
  return res.json();
}
