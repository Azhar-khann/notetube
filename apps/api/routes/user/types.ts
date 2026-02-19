// User stats types
export interface Stats {
  title: string;
  value: number;
}

// Weekly learning activity
export interface WeeklyVideoData {
  day: string;
  videosCompleted: number;
}

// Knowledge structure
export interface KnowledgeItem {
  name: string;
  value: number;
}

// Last watched video info
export interface LastWatchedVideo {
  id: string;
  title: string;
  duration: number; // in seconds
  watchProgress: number; // in seconds
}

// Collection type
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
  lastWatchedVideo?: LastWatchedVideo;
}

// Recommended content
export interface RecommendedContent {
  id: string;
  type: 'video' | 'playlist';
  title: string;
  description: string;
  link: string;
  videoCount?: number; // Only for playlists
  totalDuration: number; // in minutes
  matchPercentage: number;
  added: boolean;
}

// Database query result types
export interface UserStatsQueryResult {
  totalCollections: number;
  totalVideos: number;
  completedVideos: number;
  totalWatchTime: number; // in minutes
  totalGoals: number;
  completedGoals: number;
}

export interface WeeklyActivityQueryResult {
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  videosCompleted: number;
}

export interface KnowledgeStructureQueryResult {
  subject: string;
  videoCount: number;
}

// Collections with videos for AI recommendations
export interface CollectionWithVideos {
  id: string;
  collection_title: string;
  collection_description: string | null;
  subject: string;
  videos: Array<{
    title: string;
    description: string | null;
  }>;
}

// User type
export interface User {
  id: string; // Internal UUID
  clerkId: string; // Clerk user ID
  firstName: string;
  lastName: string;
  email: string;
  created_at: string;
  subscription: 'free' | 'pro';
  status: string;
  lemonsqueezy_customer_id: string | null;
  videosAdded?: number;
  streak: number; // Consecutive days of video completions
  trialEndsAt: string | null;
  isOnTrial: boolean;
}

// Monthly learning hours types
export interface LearningHourItem {
  id: string;                // Collection ID
  collectionName: string;    // Collection title
  hours: number;             // Learning hours spent (from videos table watchProgress)
  videoCount: number;        // Videos watched in this collection
  subject: string;           // Subject category
}

export interface MonthlyLearningHours {
  totalHours: number;        // Total learning hours this month
  collections: LearningHourItem[];
}




