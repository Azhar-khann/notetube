import { z } from 'zod';
import type { VideoBreakdown, TopicWithChapters, Chapter } from '../videos/types';

// Export video types for use in this module
export type { VideoBreakdown, TopicWithChapters, Chapter };

// Core breakdown types

export interface Subtopic {
  id: string; // UUID (same as source chapter.id)
  title: string;
  description: string;
  timestamp: string; // "0:45"
  duration: string; // "3min"
  keyPoints: string[];
  tags: string[];
  details?: string; // Optional - undefined initially, populated when requested
}

export interface MainTopic {
  name: string;
  description: string;
  duration: number; // in seconds
  subtopics: Subtopic[];
}

export interface KeyTakeaway {
  title: string;
  description: string[];
}

export interface TopicNode {
  name: string;
  description: string;
  children?: TopicNode[];
}

export interface ConceptMapData {
  mainNode: TopicNode;
}

export interface Breakdown {
  title: string;
  videoDuration: number; // in seconds
  overview: string;
  mainTopics: MainTopic[];
  keyTakeaways: KeyTakeaway[];
  conceptMap: ConceptMapData;
}

// Request validation schemas
export const generateBreakdownSchema = z.object({
  videoId: z.string().uuid()
});

export type GenerateBreakdownRequest = z.infer<typeof generateBreakdownSchema>;

export const getSubtopicDetailsSchema = z.object({
  videoId: z.string().uuid(),
  subtopicId: z.string().uuid()
});

export type GetSubtopicDetailsRequest = z.infer<typeof getSubtopicDetailsSchema>;

// LLM response validation schemas

// Title and Overview enhancement (for Phase 0)
export const LLMEnhancedTitleAndOverviewSchema = z.object({
  title: z.string().min(10).max(200),      // Clear, informative, concise
  overview: z.string().min(50)             // No max limit - target ~500 but allow longer
});

export type LLMEnhancedTitleAndOverview = z.infer<typeof LLMEnhancedTitleAndOverviewSchema>;

// Topic enhancement (without details for subtopics)
export const LLMTopicEnhancementSchema = z.object({
  description: z.string().max(215),
  subtopics: z.array(z.object({
    title: z.string(),
    description: z.string(),
    keyPoints: z.array(z.string()),
    tags: z.array(z.string())
    // details omitted - generated separately
  }))
});

export type LLMTopicEnhancement = z.infer<typeof LLMTopicEnhancementSchema>;

// Subtopic details generation
export const LLMSubtopicDetailsSchema = z.object({
  details: z.string() // No length limit - can be comprehensive
});

export type LLMSubtopicDetails = z.infer<typeof LLMSubtopicDetailsSchema>;

// Key takeaways generation
export const LLMKeyTakeawaysSchema = z.object({
  keyTakeaways: z.array(z.object({
    title: z.string(),
    description: z.array(z.string())
  }))
});

export type LLMKeyTakeawaysResponse = z.infer<typeof LLMKeyTakeawaysSchema>;

// Flexible mind map schema - recursive definition using z.lazy
const TopicNodeSchemaRecursive: z.ZodType<TopicNode> = z.lazy(() =>
  z.object({
    name: z.string(),
    description: z.string(),
    children: z.array(TopicNodeSchemaRecursive).optional()
  })
);

export const LLMConceptMapSchema = z.object({
  mainNode: TopicNodeSchemaRecursive
});

export type LLMConceptMapResponse = z.infer<typeof LLMConceptMapSchema>;

// Database return types

export interface BreakdownRow {
  id: string;
  video_id: string;
  user_id: string;
  title: string;
  video_duration: number;
  overview: string;
  main_topics: any; // JSONB
  key_takeaways: any; // JSONB
  concept_map: any; // JSONB
  created_at: Date;
  updated_at: Date;
}

export interface VideoBreakdownData {
  title: string;
  duration: number;
  breakdown: VideoBreakdown | null;
}
