import { z } from 'zod';
import type { VideoBreakdown, TopicWithChapters, Chapter } from '../videos/types';

// Re-export video types for convenience
export type { VideoBreakdown, TopicWithChapters, Chapter };

// ===========================
// Core Quiz Types (matching frontend contract)
// ===========================

export interface Choice {
  choiceIndex: number;
  choice: string;
}

export interface Question {
  id: number;
  question: string;
  choices: Choice[];
  correctAnswer?: number; // Only present after submission
  userAnswer: number | null;
}

export interface QuizTopic {
  name: string;
  questions: Question[];
}

export interface Quiz {
  title: string;
  isSubmitted: boolean;
  score: number;
  topics: QuizTopic[];
}

// ===========================
// Request Validation Schemas
// ===========================

export const generateQuizSchema = z.object({
  videoId: z.string().uuid()
});

export type GenerateQuizRequest = z.infer<typeof generateQuizSchema>;

export const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.number()) // { questionId: choiceIndex } - keys are strings in JSON
});

export type SubmitQuizRequest = z.infer<typeof submitQuizSchema>;

// ===========================
// LLM Response Validation Schemas
// ===========================

// Title generation (Phase 0)
export const LLMQuizTitleSchema = z.object({
  title: z.string().min(5).max(100)
});

export type LLMQuizTitle = z.infer<typeof LLMQuizTitleSchema>;

// Question generation per topic (Phase 1)
export const LLMTopicQuestionsSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string().min(10),
      choices: z.array(z.string()).length(4),
      correctAnswer: z.number().min(0).max(3)
    })
  )
});

export type LLMTopicQuestions = z.infer<typeof LLMTopicQuestionsSchema>;

// ===========================
// Database Types
// ===========================

export interface QuizRow {
  id: string;
  video_id: string;
  user_id: string;
  title: string;
  topics: any; // JSONB
  is_submitted: boolean;
  score: number;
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

// Question with correctAnswer always present (during generation)
export interface QuestionWithCorrectAnswer extends Omit<Question, 'correctAnswer'> {
  correctAnswer: number; // Required during generation
}

// Quiz topic with all questions having correct answers
export interface QuizTopicInternal {
  name: string;
  questions: QuestionWithCorrectAnswer[];
}
