import { z } from "zod";
import { generateStructuredWithWebSearch } from '../../../lib/llm';
import type { CollectionWithVideos, RecommendedContent } from "../types";
import logger from '../../../lib/logger';

const MAX_COLLECTIONS = 15;
const MAX_VIDEOS_PER_COLLECTION = 10;

/**
 * Prepares collection data for LLM by limiting to recent collections and videos
 */
function prepareDataForLLM(data: CollectionWithVideos[]): CollectionWithVideos[] {
  const limitedCollections = data.slice(0, MAX_COLLECTIONS);
  return limitedCollections.map(collection => ({
    ...collection,
    videos: collection.videos.slice(0, MAX_VIDEOS_PER_COLLECTION)
  }));
}

/**
 * Builds user prompt with subject summary and collection details
 */
function buildUserPrompt(collections: CollectionWithVideos[]): string {
  // Build subject distribution summary
  const subjectCounts = collections.reduce((acc, c) => {
    acc[c.subject] = (acc[c.subject] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const subjectSummary = Object.entries(subjectCounts)
    .map(([subject, count]) => `- ${subject}: ${count} collection${count > 1 ? 's' : ''}`)
    .join('\n');

  // Build detailed collection information
  const collectionDetails = collections.map(c => {
    const videoTitles = c.videos.length > 0
      ? c.videos.map(v => `  - ${v.title}`).join('\n')
      : '  (No videos yet)';

    return `
Collection: "${c.collection_title}"
Subject: ${c.subject}
Description: ${c.collection_description || 'No description'}
Videos (${c.videos.length}):
${videoTitles}`;
  }).join('\n---\n');

  return `
LEARNER'S CURRENT KNOWLEDGE:

Subject Distribution:
${subjectSummary}

Collection Details:
${collectionDetails}

Based on this learning history, I need you to:

1. Generate 3 personalized learning recommendations that will help them level up
2. For EACH recommendation, use web search to find a relevant YouTube video or playlist
3. Return the results in the following JSON format:

{
  "recommendations": [
    {
      "title": "string - Title of the recommendation",
      "description": "string - Brief description of what this covers. Max 75 characters",
      "youtubeLink": "string - ACTUAL YouTube video or playlist URL you found via WEB SEARCH",
      "contentType": "string - Either 'video' or 'playlist'",
      "estimatedDuration": "number - Estimated total duration in minutes",
      "matchPercentage": "number - How well this matches their learning profile (0-100)",
      "reason": "string - Why this helps them level up based on their learning history"
    }
  ]
}

REQUIREMENTS:
1. DIVERSITY: Include mix of advanced topics (in subjects they're studying), complementary subjects (new areas), and specific skills
2. VIDEO DURATION: For single videos (not playlists), only recommend videos that are 4 hours or less. Discard any video longer than 4 hours.
3. REAL LINKS: Use web search to find actual, currently available YouTube videos/playlists for each recommendation
4. RELEVANCE: Ensure recommendations build on or complement their existing knowledge
5. SPECIFICITY: Be specific (e.g., "Python Decorators and Metaprogramming" not "Learn Python")
6. MATCH PERCENTAGE: Assign a realistic match percentage based on relevance to their current learning

Return ONLY the JSON object, no additional text.`;
}


export const LLMRecommendationsSchema = z.object({
  recommendations: z.array(z.object({
    title: z.string(),
    description: z.string().optional(),
    youtubeLink: z.string(),
    contentType: z.string(),
    estimatedDuration: z.coerce.number().optional(),
    matchPercentage: z.coerce.number().optional(),
    reason: z.string().optional()
  }))
});

/**
 * Converts validated LLM output to RecommendedContent format
 */
function toRecommendedContent(parsed: z.infer<typeof LLMRecommendationsSchema>): RecommendedContent[] {
  return parsed.recommendations.map((rec, index) => ({
    id: crypto.randomUUID(),
    type: rec.contentType === 'playlist' ? 'playlist' : 'video',
    title: rec.title || `Recommendation ${index + 1}`,
    description: rec.description || '',
    link: rec.youtubeLink || '',
    videoCount: rec.contentType === 'playlist' ? (rec.estimatedDuration ? Math.ceil(rec.estimatedDuration / 15) : undefined) : undefined,
    totalDuration: rec.estimatedDuration || 30,
    matchPercentage: rec.matchPercentage || 75, // Use AI-provided match percentage
    added: false
  }));
}

/**
 * Generates AI-powered personalized learning recommendations with web search
 */
export async function generateRecommendations(
  collectionsData: CollectionWithVideos[]
): Promise<RecommendedContent[]> {
  // Handle edge case: no collections
  if (collectionsData.length === 0) {
    return [];
  }

  // Prepare and limit data to prevent token overflow
  const limitedData = prepareDataForLLM(collectionsData);

  try {
    const userPrompt = buildUserPrompt(limitedData);

    const parsed = await generateStructuredWithWebSearch('recommendations', LLMRecommendationsSchema, userPrompt);
    const recommendations = toRecommendedContent(parsed);

    // Return up to 3 recommendations
    return recommendations.slice(0, 3);
  } catch (error) {
    logger.error('Error generating recommendations:', error);
    // Return empty array on error
    return [];
  }
}
