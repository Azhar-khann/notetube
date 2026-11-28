import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { strictModeViolations, toStrictJsonSchema } from '../lib/strictJsonSchema';
import {
  LLMConceptMapSchema, LLMEnhancedTitleAndOverviewSchema, LLMKeyTakeawaysSchema, LLMTopicEnhancementSchema,
} from '../routes/breakdown/types';
import { LLMQuizTitleSchema, LLMTopicQuestionsSchema } from '../routes/quiz/types';
import { roadmapContentSchema } from '../routes/roadmap/types';
import { LLMVideoBreakdownSchema } from '../routes/videos/services/generateVideoBreakdown';
import { LLMSimplifiedBreakdownSchema } from '../routes/videos/services/generateSimplifiedChapters';
import { CollectionInfoSchema } from '../routes/videos/services/generateCollectionInfo';
import { TopicSelectionSchema } from '../routes/messages/services/generateResponse';

// Every schema passed to generateStructured() in the codebase.
const schemas: Record<string, z.ZodType> = {
  videoBreakdown: LLMVideoBreakdownSchema,
  simplifiedChapters: LLMSimplifiedBreakdownSchema,
  collectionInfo: CollectionInfoSchema,
  titleAndOverview: LLMEnhancedTitleAndOverviewSchema,
  topicEnhancement: LLMTopicEnhancementSchema,
  keyTakeaways: LLMKeyTakeawaysSchema,
  mindMap: LLMConceptMapSchema,
  quizTitle: LLMQuizTitleSchema,
  quizQuestions: LLMTopicQuestionsSchema,
  topicRouting: TopicSelectionSchema,
  roadmap: roadmapContentSchema,
};

describe('LLM schemas are accepted by OpenAI strict structured output', () => {
  for (const [task, schema] of Object.entries(schemas)) {
    it(task, () => {
      expect(strictModeViolations(toStrictJsonSchema(schema))).toEqual([]);
    });
  }

  it('keeps the recursive mind map as a $ref', () => {
    expect(JSON.stringify(toStrictJsonSchema(LLMConceptMapSchema))).toContain('$ref');
  });

  it('keeps array and number bounds that strict mode supports', () => {
    const question = toStrictJsonSchema(LLMTopicQuestionsSchema).properties.questions.items;
    expect(question.properties.choices).toMatchObject({ minItems: 4, maxItems: 4 });
    expect(question.properties.correctAnswer).toMatchObject({ minimum: 0, maximum: 3 });
  });
});
