// Request body for POST /categories/:categoryId/collections
export interface CreateCollectionRequest {
  title: string;
  description: string;
}

// Request body for PUT /collections/:id
export interface UpdateCollectionRequest {
  title?: string;
  description?: string;
}

// API response for collection (basic info after create/update)
export interface CollectionResponse {
  id: string;
  title: string;
  description: string;
  subject: string;
  categoryId: string | null;
  lastActivity: string;
  createdAt: string;
  updatedAt: string;
}

// Full collection details with video stats (for GET /collections/:id)
export interface Collection {
  id: string;
  title: string;
  description: string;
  subject: string;
  videoCount: number;
  completedVideos: number;
  overallQuizScore?: number;
  quizzesCompleted?: number;
  totalQuizzes?: number;
  lastActivity: string; // ISO string
  lastWatchedVideo?: {
    id: string;
    title: string;
    duration: number;
    watchProgress: number;
  };
}

// Video list item (used in sidebar/navigation - without keyPoints)
export interface Video {
  id: string;
  title: string;
  description: string;
  duration: number; // in seconds
  youtubeId: string;
  completed: boolean;
  watchProgress: number; // in seconds
  processed: boolean; // true if breakdown exists, false otherwise
}

// Response from GET /collections/:id/videos
export interface CollectionVideosResponse {
  videos: Video[];
}

