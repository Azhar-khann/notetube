import { Router } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import {
  getUserStats,
  getCurrentCollection,
  getWeeklyActivity,
  getKnowledgeStructure,
  getCollectionsWithVideosForRecommendations,
  getTodaysRecommendations,
  getLatestRecommendations,
  saveRecommendations,
  getUser,
  getMonthlyLearningHours
}
from './db';
import type {Stats,WeeklyVideoData,KnowledgeItem,RecommendedContent} from './types';
import { generateRecommendations } from './services/generateRecommendations';
import { isDemoMode } from '../../lib/demoMode';

const router = Router();

/**
 * GET /user
 * Returns user profile data with video count and learning streak
 */
router.get('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = await getUser(req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json(user);
}));

/**
 * GET /api/user/stats
 * Returns user statistics: collections, videos, completed, learning hours, goals
 */
router.get('/stats', tryCatchWrapper(async (req: AuthRequest, res) => {
  const stats = await getUserStats(req.user!.id);

  const statsCards: Stats[] = [
    { title: 'Collections', value: stats.totalCollections },
    { title: 'Total Videos', value: stats.totalVideos  },
    { title: 'Completed', value: stats.completedVideos  },
    { title: 'Learning Hours', value: Math.floor((stats.totalWatchTime) / 60) },
    { title: 'Goals Created', value: stats.totalGoals }, // TODO: Implement later
    { title: 'Goals Achieved', value: stats.completedGoals }, // TODO: Implement later
  ];

  return res.json(statsCards);
}));

/**
 * GET /api/user/collections/current
 * Returns the current collection user is working on (most recently active)
 * Returns null if no collection exists
 */
router.get('/collections/current', tryCatchWrapper(async (req: AuthRequest, res) => {
  const collection = await getCurrentCollection(req.user!.id);

  return res.json(collection); // Returns null if no collection, or collection object
}));

/**
 * GET /api/user/weekly-activity
 * Returns videos completed per day for the last 7 days, oldest first and today last,
 * so the chart always has a week behind it (a calendar week is empty on a Monday).
 */
router.get('/weekly-activity', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { today, days } = await getWeeklyActivity(req.user!.id);
  const counts = new Map(days.map(d => [d.date, d.videosCompleted]));

  const weeklyData: WeeklyVideoData[] = [6, 5, 4, 3, 2, 1, 0].map(daysAgo => {
    const day = new Date(`${today}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() - daysAgo);
    const date = day.toISOString().slice(0, 10);
    return {
      day: day.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      date,
      videosCompleted: counts.get(date) ?? 0,
    };
  });

  return res.json(weeklyData);
}));

/**
 * GET /api/user/knowledge-structure
 * Returns knowledge structure (videos by subject)
 */
router.get('/knowledge-structure', tryCatchWrapper(async (req: AuthRequest, res) => {
  const knowledgeData = await getKnowledgeStructure(req.user!.id);

  // Define all 6 subjects to always show in the response
  const allSubjects = [
    'Mathematics',
    'Science',
    'Computer Science',
    'Engineering',
    'Humanities',
    'Social Science',
  ];

  // Create a map of existing data (subject -> count)
  const dataMap = new Map(
    knowledgeData.map(item => [item.subject, item.videoCount])
  );

  // Calculate total videos across all subjects
  const totalVideos = knowledgeData.reduce((sum, item) => sum + item.videoCount, 0);

  // Build the response with all subjects and percentages
  const knowledgeStructure: KnowledgeItem[] = allSubjects.map(subject => {
    const count = dataMap.get(subject) || 0;
    const percentage = totalVideos > 0 ? Math.round((count / totalVideos) * 100) : 0;

    return {
      name: subject,
      value: percentage
    };
  });

  return res.json(knowledgeStructure);
}));



/**
 * GET /api/user/recommendations
 * Returns AI-generated personalized learning recommendations with YouTube links
 * Uses daily caching - generates new recommendations once per day
 */
router.get('/recommendations', tryCatchWrapper(async (req: AuthRequest, res) => {
  // The read-only demo serves the recommendations it was seeded with, whatever their date.
  if (isDemoMode()) return res.json((await getLatestRecommendations(req.user!.id)) ?? []);

  // Check if we have today's recommendations cached
  const cachedRecommendations = await getTodaysRecommendations(req.user!.id);

  if (cachedRecommendations) {
    // Return cached recommendations from today
    return res.json(cachedRecommendations);
  }

  // No cache for today - generate fresh recommendations
  const collectionsData = await getCollectionsWithVideosForRecommendations(req.user!.id);
  const recommendations: RecommendedContent[] = await generateRecommendations(collectionsData);

  // Save to cache (also deletes old recommendations)
  if (recommendations.length > 0) {
    await saveRecommendations(req.user!.id, recommendations);
  }

  return res.json(recommendations);
}));

/**
 * GET /api/user/monthly-learning-hours
 * Returns learning hours in the last 30 days (today included) and their breakdown by collection
 */
router.get('/monthly-learning-hours', tryCatchWrapper(async (req: AuthRequest, res) => {
  const monthlyHours = await getMonthlyLearningHours(req.user!.id);
  
  return res.json(monthlyHours);
}));

export default router;
