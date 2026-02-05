// Types for Goals feature

// Video reference within a goal
export interface GoalVideo {
  id: string;
  title: string;
  duration: number;        // in seconds
  watchProgress: number;   // in seconds
  youtubeId: string;
  collectionId: string;
  collectionTitle: string;
  completedAt?: string;    // ISO date string when video was completed
  completed: boolean;      // whether the video is completed
}

// Goal
export interface Goal {
  id: string;
  title: string;
  description?: string;
  color: string;           // hex color for chart visualization
  targetDate: string;      // ISO date string
  createdAt: string;
  lastUpdated: string;
  completed: boolean;
  completedAt?: string;    // ISO-8601 timestamp when goal was completed
  videos: GoalVideo[];
  // Computed fields
  totalVideos: number;
  completedVideos: number;
  progressPercentage: number; // 0-100
}

// Form data for creating a new goal
export interface GoalFormData {
  title: string;
  description?: string;
  color: string;
  targetDate: string;
  videoIds: string[];
}

// Update types
export interface UpdateGoalData {
  title?: string;
  description?: string;
  color?: string;
  targetDate?: string;
}

// For the radial chart
export interface GoalProgressData {
  name: string;
  progress: number;  // 0-100
  fill: string;      // hex color
  totalVideos: number;
  completedVideos: number;
  goalId: string;
}

// For the small pie charts (video completion)
export interface VideoProgressSegment {
  name: string;
  value: number;
  color: string;
}

// Video selection from library
export interface SelectableVideo {
  id: string;
  title: string;
  duration: number;
  watchProgress: number;
  youtubeId: string;
  collectionId: string;
  collectionTitle: string;
  categoryName: string;
  selected: boolean;
}

// Extended Category type for video selector
export interface CategoryWithVideos {
  id: string;
  name: string;
  color: string;
  collections: CollectionWithVideos[];
}

export interface CollectionWithVideos {
  id: string;
  title: string;
  videos: SelectableVideo[];
}

// Progress colors for video pie chart (sequential fill)
export const VIDEO_PROGRESS_COLORS = {
  blue: '#3B82F6',    // 0-25%
  orange: '#F97316',  // 25-50%
  yellow: '#EAB308',  // 50-75%
  green: '#22C55E',   // 75-100%
  gray: '#E5E7EB',    // unfilled
} as const;

// Goal colors palette (for color picker)
export const GOAL_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#EAB308', // Yellow
  '#F97316', // Orange
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#0EA5E9', // Sky
  '#84CC16', // Lime
] as const;
