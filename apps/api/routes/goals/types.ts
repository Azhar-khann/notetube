import { z } from 'zod';

// ============================================
// Zod Validation Schemas
// ============================================

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

// POST /goals - Create new goal
export const createGoalSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  color: z.string().regex(hexColorRegex, 'Invalid hex color format'),
  targetDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format'
  }),
  videoIds: z.array(z.string().uuid()).default([])
});

// PATCH /goals/:goalId - Update goal
export const updateGoalSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  color: z.string().regex(hexColorRegex).optional(),
  targetDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format'
  }).optional()
});

// POST /goals/:goalId/videos - Add videos to goal
export const addVideosToGoalSchema = z.object({
  videoIds: z.array(z.string().uuid()).min(1)
});

// ============================================
// TypeScript Interfaces (Response Types)
// ============================================

export interface GoalVideo {
  id: string;
  title: string;
  duration: number;
  watchProgress: number;
  youtubeId: string;
  collectionId: string;
  collectionTitle: string;
  completed: boolean;
  completedAt?: string;
}

export interface GoalResponse {
  id: string;
  title: string;
  description?: string;
  color: string;
  targetDate: string;
  createdAt: string;
  lastUpdated: string;
  completed: boolean;
  completedAt?: string;  // ISO-8601 timestamp when goal was completed (most recent video completion)
  videos: GoalVideo[];
  totalVideos: number;
  completedVideos: number;
  progressPercentage: number;
}

export interface SelectableVideo {
  id: string;
  title: string;
  duration: number;
  watchProgress: number;
  youtubeId: string;
  collectionId: string;
  collectionTitle: string;
}

export interface CollectionWithVideos {
  id: string;
  title: string;
  videos: SelectableVideo[];
}

export interface CategoryWithVideos {
  id: string;
  name: string;
  color: string;
  collections: CollectionWithVideos[];
}

export type CreateGoalRequest = z.infer<typeof createGoalSchema>;
export type UpdateGoalRequest = z.infer<typeof updateGoalSchema>;
export type AddVideosToGoalRequest = z.infer<typeof addVideosToGoalSchema>;
