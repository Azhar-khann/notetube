// API response type for a single category without collections
export interface CategoryBase {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

// Collection data nested inside category (for GET /categories)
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

// Full category with nested collections (for GET /categories)
export interface CategoryWithCollections {
  id: string;
  name: string;
  description: string;
  color: string;
  position: number;
  collections: Collection[];
}

// Request body for POST /categories
export interface CreateCategoryRequest {
  name: string;
  description: string;
  color: string; // hex color like "#FF5733"
}

// Request body for PUT /categories/:id
export interface UpdateCategoryRequest {
  name?: string;
  description?: string;
  color?: string;
}
