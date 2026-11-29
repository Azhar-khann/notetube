/**
 * Structured outputs used by the eval harness. Registered in lib/llmSchemas.ts,
 * so the strict-mode test and the smoke script cover them like the app's own.
 */
import { z } from 'zod';

/** Three questions a learner might ask the tutor chat, generated once per video by the judge model. */
export const ChatQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string().min(10).max(300),
        referenceAnswer: z.string().min(10).max(600),
        answerStartSec: z.number().min(0),
        answerEndSec: z.number().min(0),
      })
    )
    .length(3),
});

export type ChatQuestions = z.infer<typeof ChatQuestionsSchema>;

/**
 * One judge reply: a 1-5 score and a one-line reason per (item, criterion).
 * `videoClaimFlags` is used by the quiz judge only: items whose underlying claim
 * in the video itself is wrong or misleading (scores still follow the transcript).
 */
export const JudgmentSchema = z.object({
  judgments: z.array(
    z.object({
      itemId: z.string().min(1).max(40),
      criterion: z.string().min(1).max(40),
      score: z.number().int().min(1).max(5),
      reason: z.string().min(3).max(200),
    })
  ),
  videoClaimFlags: z.array(
    z.object({
      itemId: z.string().min(1).max(40),
      reason: z.string().min(3).max(200),
    })
  ),
});

export type JudgmentReply = z.infer<typeof JudgmentSchema>;
