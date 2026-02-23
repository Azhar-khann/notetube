import { z } from 'zod';
import type { VideoBreakdown, TopicWithChapters, Chapter } from '../videos/types';

// Re-export for convenience
export type { VideoBreakdown, TopicWithChapters, Chapter };

// ===========================
// Core Reading Types (matching frontend contract)
// ===========================

export interface Reading {
  id: number;
  title: string;
  url: string;
  source: string;
  readMinutes?: number;
  excerpt: string;
  tags?: string[];
  completed: boolean;
  sourceAuthority?: 'high' | 'medium' | 'unknown';
  authorCredentials?: string;
  learningOutcomes?: string[];
}

export interface ReadingTopic {
  topic: string;
  description: string;
  readings: Reading[];
}

export interface ReadingsResponse {
  readings: ReadingTopic[];
}

// ===========================
// Request Validation Schemas
// ===========================

export const updateReadingStatusSchema = z.object({
  completed: z.boolean()
});

export type UpdateReadingStatusRequest = z.infer<typeof updateReadingStatusSchema>;

// ===========================
// LLM Response Validation Schemas
// ===========================

// Single reading from LLM search result
export const LLMReadingSchema = z.object({
  title: z.string().min(4).max(300),
  url: z.string().url(),
  source: z.string().min(1).max(150),
  readMinutes: z.number().min(1).max(60).optional(),
  excerpt: z.string().min(20).max(600),
  tags: z.array(z.string()).transform(tags => tags.slice(0, 5)).optional(),
  sourceAuthority: z.enum(['high', 'medium', 'unknown']).optional(),
  authorCredentials: z.string().max(200).optional(),
  learningOutcomes: z.array(z.string().max(200)).max(3).optional()
});

export type LLMReading = z.infer<typeof LLMReadingSchema>;

// Topic readings from LLM
export const LLMTopicReadingsSchema = z.object({
  description: z.string().min(20).max(400),
  readings: z.array(LLMReadingSchema).min(3).max(5)
});

export type LLMTopicReadings = z.infer<typeof LLMTopicReadingsSchema>;

// ===========================
// Database Types
// ===========================

export interface ReadingsRow {
  id: string;
  video_id: string;
  user_id: string;
  topics: ReadingTopic[];
  created_at: Date;
  updated_at: Date;
}

export interface VideoBreakdownData {
  title: string;
  breakdown: VideoBreakdown | null;
}

// ===========================
// Internal Types (used during generation)
// ===========================

export interface TopicContext {
  topic: string;
  description: string;
  chaptersContext: string;
}
