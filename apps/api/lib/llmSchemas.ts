/**
 * Every Zod schema sent to OpenAI as a strict JSON Schema, i.e. passed to
 * generateStructured() or generateStructuredWithWebSearch(), keyed by the LLM
 * task that uses it.
 *
 * tests/strictSchemas.test.ts checks each one against OpenAI's strict-mode
 * rules, and scripts/smoke.ts sends each one to the real models. When you add a
 * new structured output, add its schema here.
 */
import type { z } from 'zod';
import type { LLMTask } from './llm';
import {
  LLMConceptMapSchema, LLMEnhancedTitleAndOverviewSchema, LLMKeyTakeawaysSchema, LLMTopicEnhancementSchema,
} from '../routes/breakdown/types';
import { LLMQuizTitleSchema, LLMTopicQuestionsSchema } from '../routes/quiz/types';
import { roadmapContentSchema } from '../routes/roadmap/types';
import { LLMVideoBreakdownSchema } from '../routes/videos/services/generateVideoBreakdown';
import { LLMSimplifiedBreakdownSchema } from '../routes/videos/services/generateSimplifiedChapters';
import { CollectionInfoSchema } from '../routes/videos/services/generateCollectionInfo';
import { TopicSelectionSchema } from '../routes/messages/services/generateResponse';
import { SubjectSchema } from '../shared/services/determineSubject';
import { LLMTopicReadingsSchema } from '../routes/readings/types';
import { LLMRecommendationsSchema } from '../routes/user/services/generateRecommendations';
import { ChatQuestionsSchema, JudgmentSchema } from '../evals/judge/schemas';

export const STRUCTURED_OUTPUT_SCHEMAS: Partial<Record<LLMTask, z.ZodType>> = {
  videoBreakdown: LLMVideoBreakdownSchema,
  simplifiedChapters: LLMSimplifiedBreakdownSchema,
  collectionInfo: CollectionInfoSchema,
  subject: SubjectSchema,
  titleAndOverview: LLMEnhancedTitleAndOverviewSchema,
  topicEnhancement: LLMTopicEnhancementSchema,
  keyTakeaways: LLMKeyTakeawaysSchema,
  mindMap: LLMConceptMapSchema,
  quizTitle: LLMQuizTitleSchema,
  quizQuestions: LLMTopicQuestionsSchema,
  topicRouting: TopicSelectionSchema,
  roadmap: roadmapContentSchema,
  readings: LLMTopicReadingsSchema, // with web search
  recommendations: LLMRecommendationsSchema, // with web search
  evalQuestions: ChatQuestionsSchema, // eval harness only
  evalJudge: JudgmentSchema, // eval harness only
};
