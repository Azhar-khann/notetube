import { ChatOpenAI } from "@langchain/openai";
import { db } from '../../../db';
import { videos, collections } from '../../../db/schema';
import { eq, asc, sql } from 'drizzle-orm';
import logger from '../../../lib/logger';

const ALLOWED_SUBJECTS = [
  'Mathematics',
  'Science',
  'Computer Science',
  'Engineering',
  'Humanities',
  'Social Science'
] as const;

type Subject = typeof ALLOWED_SUBJECTS[number];

/**
 * Fetch all video titles and descriptions for a collection
 */
async function getCollectionVideoContent(collectionId: string): Promise<{
  titles: string[];
  descriptions: string[];
}> {
  const rows = await db
    .select({ title: videos.title, description: videos.description })
    .from(videos)
    .where(eq(videos.collectionId, collectionId))
    .orderBy(asc(videos.createdAt));

  return {
    titles: rows.map(r => r.title),
    descriptions: rows.map(r => r.description || '').filter(d => d),
  };
}

/**
 * Update the collection's subject in the database
 */
async function updateCollectionSubject(
  collectionId: string,
  subject: Subject
): Promise<void> {
  await db
    .update(collections)
    .set({ subject, updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(collections.id, collectionId));
}

/**
 * Determine subject from aggregated video content using LLM
 */
async function determineSubjectFromVideos(
  titles: string[],
  descriptions: string[]
): Promise<Subject> {
  const llm = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-4.1-mini',
    temperature: 0,
  });

  const prompt = `You are a learning content classifier. Analyze these videos and classify the collection into ONE subject:

1. Mathematics
2. Science
3. Computer Science
4. Engineering
5. Humanities
6. Social Science

Video Titles:
- ${titles.join('\n- ')}

Video Descriptions (sample):
- ${descriptions.slice(0, 10).join('\n- ') || 'No descriptions'}

Respond with ONLY the subject name:`;

  try {
    const response = await llm.invoke(prompt);
    const subject = response.content.toString().trim();

    if (ALLOWED_SUBJECTS.includes(subject as Subject)) {
      return subject as Subject;
    }

    const matched = ALLOWED_SUBJECTS.find(s =>
      subject.toLowerCase().includes(s.toLowerCase())
    );

    return matched || 'Computer Science';
  } catch (error) {
    logger.error('Error determining subject from videos:', error);
    return 'Computer Science';
  }
}

/**
 * Recalculate and update collection subject based on all videos
 * This is the main entry point - designed to be fire-and-forget
 */
export async function recalculateCollectionSubject(
  collectionId: string
): Promise<void> {
  try {
    logger.info(`[SubjectRecalc] Starting for collection ${collectionId}`);

    const { titles, descriptions } = await getCollectionVideoContent(collectionId);

    if (titles.length === 0) {
      logger.warn(`[SubjectRecalc] No videos found for collection ${collectionId}`);
      return;
    }

    logger.info(`[SubjectRecalc] Found ${titles.length} videos for collection ${collectionId}`);

    const newSubject = await determineSubjectFromVideos(titles, descriptions);
    await updateCollectionSubject(collectionId, newSubject);

    logger.info(`[SubjectRecalc] Updated collection ${collectionId} to "${newSubject}"`);
  } catch (error) {
    logger.error(`[SubjectRecalc] Failed for collection ${collectionId}:`, error);
  }
}

/**
 * Triggers subject recalculation in the background (fire-and-forget)
 * Uses setImmediate to defer execution until after the current event loop
 * This ensures the video add response is returned immediately
 */
export function triggerSubjectRecalculation(collectionId: string): void {
  setImmediate(() => {
    recalculateCollectionSubject(collectionId).catch((error) => {
      logger.error(`[SubjectRecalc] Unhandled error for ${collectionId}:`, error);
    });
  });
}
