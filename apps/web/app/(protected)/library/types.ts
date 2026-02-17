// Types for Learning Categories and Collections

// Import shared types
import type {Collection} from "../../types/index";

// Re-export for convenience
export type { Collection };

// Learnings-specific types
export interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  position: number;
  collections: Collection[]; // Keep as required array, but can be empty []
}

export interface CollectionFormData {
  title: string;
  description: string;
}

export interface CategoryFormData {
  name: string;
  description: string;
  color: string;
}

// For adding single video
export interface AddVideoFormData {
  youtubeVideoLink: string;
  collectionId?: string; // Optional - will add to this collection
  categoryId?: string; // Optional - will create uncategorized collection in this category
}

// For adding playlist
export interface AddPlaylistFormData {
  youtubePlaylistLink: string;
  categoryId?: string; // Optional - backend will create uncategorized collection
  collectionId?: string; // Optional - backend will add to this collection
}

// Response when adding video
export interface AddVideoResponse {
  videoId: string;
  collectionId: string;
}

// Response when adding playlist
export interface AddPlaylistResponse {
  videoId: string;          // First video ID
  collectionId: string;
  videosAdded: number;
  processedImmediately: number;
  pendingProcessing: number;
  skipped: number;          // Videos without transcripts
}

