// ============================================
// Shared Types - Used Across Multiple Routes
// ============================================

// Last watched video info (used in collection cards, video player, etc.)
export interface LastWatchedVideo {
  id: string;
  title: string;
  duration: number; // in seconds
  watchProgress: number; // in seconds
}

// Collection type (used in learnings, dashboard, video player navigation, etc.)
export interface Collection {
  id: string;
  title: string;
  description: string;
  subject: string;
  videoCount: number;
  completedVideos: number;
  quizScore?: number;
  overallQuizScore?: number;
  quizzesCompleted?: number;
  totalQuizzes?: number;
  lastActivity: Date | string; // ISO string or Date object from backend
  lastWatchedVideo?: LastWatchedVideo;
}

// User data with subscription info
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  created_at: string;
  subscription: 'free' | 'pro';
  status: string; // subscription status
  lemonsqueezy_customer_id: string;
  videosAdded?: number; // Track how many videos user has added
  streak: number; // Track user's learning streak in days
  trialEndsAt: string | null;
  isOnTrial: boolean;
}