import { Router } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import { isDemoMode } from '../../lib/demoMode';
import { getVideoBreakdownData, getQuiz, saveQuiz, updateQuizSubmission } from './db';
import { generateQuiz } from './services/generateQuiz';
import { submitQuizSchema } from './types';
import { createTask, completeTask, failTask, getActiveTasks } from '../generation-tasks/db';

const router = Router();

/**
 * GET /videos/:videoId/quiz
 * Fetch cached quiz for a video
 *
 * Returns quiz without correctAnswer fields unless already submitted
 * Returns 404 if quiz hasn't been generated yet
 */
router.get(
  '/videos/:videoId/quiz',
  tryCatchWrapper(async (req: AuthRequest, res) => {

    const { videoId } = req.params;

    // Check for cached quiz
    const cached = await getQuiz(videoId, req.user!.id);

    if (!cached) {
      return res.status(404).json({
        error: 'Quiz not found',
        message: 'Quiz has not been generated for this video. Use POST /videos/:videoId/quiz/generate to create it.'
      });
    }

    // Remove correctAnswer field if not submitted (prevent cheating)
    if (!cached.isSubmitted) {
      cached.topics = cached.topics.map((topic) => ({
        ...topic,
        questions: topic.questions.map((q) => {
          const { correctAnswer, ...questionWithoutAnswer } = q as any;
          return questionWithoutAnswer;
        })
      }));
    }

    return res.json(cached);
  })
);

/**
 * POST /videos/:videoId/quiz/generate
 * Generate new quiz from video breakdown
 *
 * This is a synchronous operation that may take 6-13 seconds
 * depending on the number of topics.
 *
 * Process:
 * 1. Verify video exists and has breakdown
 * 2. Generate quiz with parallel LLM calls
 * 3. Cache result in database (UPSERT)
 * 4. Return generated quiz (without correct answers)
 */
router.post(
  '/videos/:videoId/quiz/generate',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;

    logger.info(`[POST /quiz/generate] Starting for video: ${videoId}`);

    // Prevent duplicate generation
    const existingTasks = await getActiveTasks(req.user!.id, 'quiz', videoId);
    if (existingTasks.some(t => t.status === 'processing')) {
      return res.status(409).json({ error: 'Generation already in progress' });
    }

    const taskId = await createTask(req.user!.id, 'quiz', videoId);

    // Get source breakdown data
    const videoData = await getVideoBreakdownData(videoId, req.user!.id);

    if (!videoData) {
      await failTask(taskId, 'Video not found');
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!videoData.breakdown) {
      await failTask(taskId, 'Breakdown not available');
      return res.status(400).json({
        error: 'Breakdown not available',
        message:
          'This video does not have a breakdown. Generate the breakdown first before creating a quiz.'
      });
    }

    // Verify breakdown has topics
    if (!videoData.breakdown.topics || videoData.breakdown.topics.length === 0) {
      await failTask(taskId, 'Insufficient content');
      return res.status(400).json({
        error: 'Insufficient content',
        message: 'Video breakdown has no topics to generate questions from.'
      });
    }

    try {
      // Generate quiz with LLM
      const startTime = Date.now();
      const quiz = await generateQuiz(videoData.title, videoData.breakdown, videoId, req.user!.id);
      const generationTime = Date.now() - startTime;

      // Cache the result (UPSERT)
      await saveQuiz(videoId, req.user!.id, quiz);
      await completeTask(taskId);

      logger.info(`[POST /quiz/generate] Generated and cached in ${generationTime}ms`);

      // Return quiz without correct answers (prevent cheating)
      const quizResponse = {
        ...quiz,
        topics: quiz.topics.map((topic) => ({
          ...topic,
          questions: topic.questions.map((q) => {
            const { correctAnswer, ...questionWithoutAnswer } = q as any;
            return questionWithoutAnswer;
          })
        }))
      };

      return res.status(201).json(quizResponse);
    } catch (error) {
      await failTask(taskId, error instanceof Error ? error.message : 'Generation failed');
      throw error;
    }
  })
);

/**
 * POST /videos/:videoId/quiz/submit
 * Submit quiz answers and get results
 *
 * Request body: { answers: { [questionId: string]: choiceIndex } }
 * Response: Full quiz with correct answers and score
 */
router.post(
  '/videos/:videoId/quiz/submit',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;
    const { answers } = submitQuizSchema.parse(req.body);

    // Get existing quiz
    const quiz = await getQuiz(videoId, req.user!.id);

    if (!quiz) {
      return res.status(404).json({
        error: 'Quiz not found',
        message: 'Generate the quiz first before submitting answers.'
      });
    }

    // Calculate score and update user answers
    let correctCount = 0;
    const updatedTopics = quiz.topics.map((topic) => ({
      ...topic,
      questions: topic.questions.map((q) => {
        const userAnswer = answers[q.id.toString()] ?? null;
        const isCorrect = userAnswer === (q as any).correctAnswer;
        if (isCorrect) correctCount++;

        return {
          ...q,
          userAnswer
        };
      })
    }));

    // Update database with submission
    const submittedQuiz = {
      ...quiz,
      topics: updatedTopics,
      isSubmitted: true,
      score: correctCount
    };

    // The read-only demo grades the quiz but doesn't save it, so every visitor gets a fresh one.
    if (!isDemoMode()) {
      await updateQuizSubmission(videoId, req.user!.id, submittedQuiz);
    }

    logger.info(
      `[POST /quiz/submit] User scored ${correctCount} out of ${updatedTopics.reduce((sum, t) => sum + t.questions.length, 0)} questions`
    );

    return res.json({
      quiz: submittedQuiz
    });
  })
);

export default router;
