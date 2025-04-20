import { Router } from "express";
import { getAuth } from "@clerk/express";
import { z } from "zod";
import { tryCatchWrapper } from "../lib/utils";
import { generateQuiz } from "../services/generateQuiz";
import { getVideoById } from "../lib/db";
import { saveQuiz, getQuizByVideo, QuizQuestion, updateQuizAnswers } from "../lib/db";

// Use mergeParams to access parent router params
const router = Router({ mergeParams: true });

// GET quiz for a video
router.get('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  
  const quiz = await getQuizByVideo(userId, collectionId, videoId);
  
  if (!quiz?.rows?.[0]) {
    return res.status(404).json({ error: 'Quiz not found' });
  }
  
  const { score, submitted, difficulty, questions } = quiz.rows[0];
  return res.json({ isSubmitted: submitted, score, difficulty, questions });
}));

// Schema for creating a new quiz
const newQuizSchema = z.object({ 
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"])
});

// CREATE a new quiz for a video
router.post('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  const { difficulty } = newQuizSchema.parse(req.body);
  
  const videoResult = await getVideoById(videoId, collectionId, userId);
  if (!videoResult?.rows?.[0]) {
    return res.status(404).json({ error: 'Video not found or access denied' });
  }
  const { youtube_video_id } = videoResult.rows[0];
  
  // Generate questions
  const questions = await generateQuiz(youtube_video_id, videoId, difficulty);
  
  // Save to database
  const savedQuiz = (await saveQuiz(videoId, questions, difficulty, 0, false)).rows[0];
  
  // Return the questions column from saved quiz
  return res.json({isSubmitted: false, score: 0, difficulty,  questions: savedQuiz.questions});
}));

// Schema for updating a quiz with answers
const updateQuizSchema = z.object({
  questionAnswers: z.record(z.string(), z.number())
});

// UPDATE a quiz with user answers
router.put('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  const { questionAnswers } = updateQuizSchema.parse(req.body);
  
  const quiz = await getQuizByVideo(userId, collectionId, videoId);
  if (!quiz?.rows?.[0]) {
    return res.status(404).json({ error: 'Quiz not found or access denied' });
  }
  
  // Update answers and calculate score
  const questions = quiz.rows[0].questions.map((q: QuizQuestion) => ({
    ...q,
    userAnswer: questionAnswers[q.id] ?? q.userAnswer
  }));
  
  // Calculate score (number of correct answers)
  const score = questions.reduce((total: number, q: QuizQuestion) => {
    return total + (q.userAnswer === q.correctAnswer ? 1 : 0);
  }, 0);
  
  const updatedQuiz = (await updateQuizAnswers(videoId, questions, score, true)).rows[0];
  
  return res.json({isSubmitted: true, score, difficulty: updatedQuiz.difficulty, questions: updatedQuiz.questions});
}));



export default router;