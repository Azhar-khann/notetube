import { Category, Collection, CollectionFormData, CategoryFormData, AddVideoFormData, AddPlaylistFormData, AddVideoResponse, AddPlaylistResponse } from "./types";
import { User } from "@/app/types";

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Fetch user data including subscription info
export async function fetchUser(token: string): Promise<User> {
  const res = await fetch(`${baseUrl}/user`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch user data');
  }
  const data = await res.json();
  return data as User;
}

// Fetch all categories
export async function fetchCategories(token: string): Promise<Category[]> {
  const res = await fetch(`${baseUrl}/categories`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch learning categories');
  }
  const data = await res.json();
  return data as Category[];
}

// Update category
export async function updateCategory(
  token: string,
  categoryId: string, 
  data: { name: string; description: string; color: string }
): Promise<void> {
  const res = await fetch(`${baseUrl}/categories/${categoryId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update category');
  }
}

// Delete category
export async function deleteCategory(token: string, categoryId: string): Promise<void> {
  const res = await fetch(`${baseUrl}/categories/${categoryId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete category');
  }
}

// Reorder categories
export async function reorderCategories(
  token: string,
  categoryPositions: { id: string; position: number }[]
): Promise<void> {
  const res = await fetch(`${baseUrl}/categories/reorder`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ positions: categoryPositions }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to reorder categories');
  }
}

// Update collection
export async function updateCollection(
  token: string,
  collectionId: string, 
  data: { title: string; description: string }
): Promise<void> {
  const res = await fetch(`${baseUrl}/collections/${collectionId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update collection');
  }
}

// Delete collection
export async function deleteCollection(token: string, collectionId: string): Promise<void> {
  const res = await fetch(`${baseUrl}/collections/${collectionId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete collection');
  }
}

// Add new collection to category
export async function addCollection(
  token: string,
  categoryId: string,
  data: CollectionFormData
): Promise<Collection> {
  const res = await fetch(`${baseUrl}/categories/${categoryId}/collections`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add collection');
  }
  const result = await res.json();
  return result as Collection;
}

// Add new category
export async function addCategory(
  token: string,
  data: CategoryFormData
): Promise<Category> {
  const res = await fetch(`${baseUrl}/categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add category');
  }
  const result = await res.json();
  return result as Category;
}

// Add single video to collection
export async function addVideo(token: string, data: AddVideoFormData): Promise<AddVideoResponse> {
  const res = await fetch(`${baseUrl}/videos/add-video`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      youtubeVideoLink: data.youtubeVideoLink,
      collectionId: data.collectionId,
      categoryId: data.categoryId,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add video');
  }
  const result = await res.json();
  return result as AddVideoResponse;
}

// Add playlist to category
export async function addPlaylist(token: string, data: AddPlaylistFormData): Promise<AddPlaylistResponse> {
  const res = await fetch(`${baseUrl}/videos/add-playlist`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      youtubePlaylistLink: data.youtubePlaylistLink,
      categoryId: data.categoryId,
      collectionId: data.collectionId,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add playlist');
  }
  const result = await res.json();
  return result as AddPlaylistResponse;
}