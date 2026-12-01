// Import shared types
import type { Collection } from '@/app/types';

// Re-export shared types for convenience
export type { Collection };

// Dashboard-specific types
export interface StatsCardType {
  title: string;
  value: number;
}

export interface WeeklyVideoData {
  day: string; // short weekday name, e.g. "Mon"
  date: string; // YYYY-MM-DD; the API sends the last 7 days, today last
  videosCompleted: number;
}

export interface KnowledgeItem {
  name: string;
  value: number;
}

export interface RecommendedContent {
  id: string;
  type: 'video' | 'playlist'; // Backend tells us the type
  title: string;
  description: string;
  link: string; // YouTube link (video or playlist)
  videoCount?: number; // Only for playlists
  totalDuration: number; // in minutes
  matchPercentage: number;
  added: boolean;
}

export interface ActivityItem {
  id: string;
  message: string;
  timestamp: Date | string; // ISO 8601 timestamp
}

export interface LearningHourItem {
  id: string;                // Collection ID
  collectionName: string;    // Collection title
  hours: number;             // Learning hours spent (from videos table watchProgress)
  videoCount: number;        // Videos watched in this collection
  subject: string;          // For color mapping (optional)
}

export interface MonthlyLearningHours {
  totalHours: number;        // Total learning hours this month
  collections: LearningHourItem[];
}