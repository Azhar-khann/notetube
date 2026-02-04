import { z } from 'zod';

// ============================================================================
// Zod Validation Schemas
// ============================================================================

/**
 * Schema for creating a roadmap - validates user prompt
 */
export const createRoadmapSchema = z.object({
  prompt: z.string()
    .min(10, 'Prompt must be at least 10 characters')
    .max(500, 'Prompt must be 500 characters or less')
    .refine(
      val => val.trim().length > 0,
      'Prompt cannot be empty or whitespace only'
    )
});

/**
 * Schema for updating a roadmap
 */
export const updateRoadmapSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title must be 255 characters or less')
});

/**
 * Schema for video resource (YouTube video or playlist)
 */
const videoResourceSchema = z.object({
  name: z.string(),
  overview: z.string(),
  link: z.string().url(),
  rating: z.number().min(0).max(5),
  totalduration: z.string(),
  channel: z.string(),
  type: z.enum(['video', 'playlist'])
});

/**
 * Schema for a topic with its resources
 */
const topicSchema = z.object({
  name: z.string(),
  overview: z.string(),
  duration: z.string(),
  resources: z.array(videoResourceSchema)
});

/**
 * Schema for complete roadmap content from LLM
 */
export const roadmapContentSchema = z.object({
  title: z.string().max(255),
  overview: z.string(),
  prerequisites: z.array(z.string()),
  learningOutcomes: z.array(z.string()),
  skills: z.array(z.string()),
  topics: z.array(topicSchema)
});

// ============================================================================
// TypeScript Type Inference from Zod Schemas
// ============================================================================

export type CreateRoadmapRequest = z.infer<typeof createRoadmapSchema>;
export type UpdateRoadmapRequest = z.infer<typeof updateRoadmapSchema>;
export type RoadmapContent = z.infer<typeof roadmapContentSchema>;

// ============================================================================
// TypeScript Interfaces (matching frontend types exactly)
// ============================================================================

/**
 * Video resource interface (YouTube video or playlist)
 */
export interface VideoResource {
  id?: string;
  name: string;
  overview: string;
  link: string;
  rating: number;
  totalduration: string;
  channel: string;
  type: 'video' | 'playlist';
  completed?: boolean;
  completedAt?: string;
}

/**
 * Topic interface with learning resources
 */
export interface Topic {
  id?: string;
  name: string;
  overview: string;
  duration: string;
  resources: VideoResource[];
  completed?: boolean;
  completedAt?: string;
}

/**
 * Full roadmap interface (detailed view for GET /api/roadmaps/:id)
 */
export interface Roadmap {
  id: string;
  title: string;
  overview: string;
  prerequisites: string[];
  learningOutcomes: string[];
  skills: string[];
  topics: Topic[];
  createdAt: string;
  totalTopics?: number;
  completedTopics?: number;
  totalResources?: number;
  completedResources?: number;
  progressPercentage?: number;
}

/**
 * Roadmap summary interface (list view for GET /api/roadmaps)
 */
export interface RoadmapSummary {
  id: string;
  title: string;
  overview: string;
  createdAt: string;
  topicsCount: number;
  resourcesCount: number;
  estimatedDuration: string;
  skillsCount: number;
  topSkills: string[];
}

/**
 * Response interface for POST /api/roadmaps
 */
export interface CreateRoadmapResponse {
  roadmapId: string;
}

// ============================================================================
// CRUD Operation Zod Schemas
// ============================================================================

/**
 * Schema for adding a new topic to a roadmap
 */
export const addTopicSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name must be 255 characters or less'),
  overview: z.string().min(1, 'Overview is required'),
  duration: z.string().min(1, 'Duration is required').max(100, 'Duration must be 100 characters or less')
});

/**
 * Schema for updating a topic
 */
export const updateTopicSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  overview: z.string().min(1).optional(),
  duration: z.string().min(1).max(100).optional()
});

/**
 * Schema for toggling topic completion
 */
export const toggleTopicCompletionSchema = z.object({
  completed: z.boolean()
});

/**
 * Schema for reordering a topic
 */
export const reorderTopicSchema = z.object({
  position: z.number().int().min(0, 'Position must be a non-negative integer')
});

/**
 * Schema for adding a new resource to a topic
 */
export const addResourceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(500, 'Name must be 500 characters or less'),
  overview: z.string().min(1, 'Overview is required').max(500, 'Overview must be 500 characters or less'),
  link: z.string().url('Must be a valid URL').max(1000, 'Link must be 1000 characters or less'),
  rating: z.number().min(0, 'Rating must be at least 0').max(5, 'Rating must be at most 5'),
  totalduration: z.string().min(1, 'Duration is required').max(100, 'Duration must be 100 characters or less'),
  channel: z.string().min(1, 'Channel is required').max(255, 'Channel must be 255 characters or less'),
  type: z.enum(['video', 'playlist'])
});

/**
 * Schema for updating a resource
 */
export const updateResourceSchema = z.object({
  name: z.string().min(1).max(500).optional(),
  overview: z.string().min(1).max(500).optional(),
  link: z.string().url().max(1000).optional(),
  rating: z.number().min(0).max(5).optional(),
  totalduration: z.string().min(1).max(100).optional(),
  channel: z.string().min(1).max(255).optional(),
  type: z.enum(['video', 'playlist']).optional()
});

/**
 * Schema for toggling resource completion
 */
export const toggleResourceCompletionSchema = z.object({
  completed: z.boolean()
});

// ============================================================================
// CRUD Request Types
// ============================================================================

export type AddTopicRequest = z.infer<typeof addTopicSchema>;
export type UpdateTopicRequest = z.infer<typeof updateTopicSchema>;
export type ToggleTopicCompletionRequest = z.infer<typeof toggleTopicCompletionSchema>;
export type AddResourceRequest = z.infer<typeof addResourceSchema>;
export type UpdateResourceRequest = z.infer<typeof updateResourceSchema>;
export type ToggleResourceCompletionRequest = z.infer<typeof toggleResourceCompletionSchema>;

// ============================================================================
// CRUD Response Types
// ============================================================================

/**
 * Response type for topic operations
 */
export interface TopicResponse {
  id: string;
  roadmapId: string;
  name: string;
  overview: string;
  duration: string;
  position: number;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  resources?: VideoResource[];
}

/**
 * Response type for resource operations
 */
export interface ResourceResponse {
  id: string;
  topicId: string;
  name: string;
  overview: string;
  link: string;
  rating: number;
  totalduration: string;
  channel: string;
  type: 'video' | 'playlist';
  position: number;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Response type for completion toggle operations
 */
export interface CompletionResponse {
  completed: boolean;
  completedAt?: string;
}
