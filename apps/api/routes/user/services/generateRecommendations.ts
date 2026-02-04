import { ChatOpenAI } from "@langchain/openai";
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


/**
 * Parses LLM response and converts to RecommendedContent format
 */
function parseRecommendations(responseText: string): RecommendedContent[] {
  try {
    // Remove markdown code blocks if present
    let cleanedText = responseText.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    // Extract JSON from response (in case there's extra text)
    const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.error("No JSON found in response. Full text:", responseText);
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[0]);
    logger.info("Parsed structure:", JSON.stringify(parsed, null, 2));

    if (!parsed.recommendations || !Array.isArray(parsed.recommendations)) {
      logger.error("Invalid structure. Parsed object keys:", Object.keys(parsed));
      throw new Error("Invalid response structure");
    }

    return parsed.recommendations.map((rec: any, index: number) => ({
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
  } catch (error) {
    logger.error('Error parsing recommendations:', error);
    throw error;
  }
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

    // Create LLM with web search capability
    const llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "gpt-4.1-mini",
      temperature: 0.0,
    }).bindTools([
      { type: "web_search_preview" }
    ]);

    // Invoke with web search enabled
    const response = await llm.invoke(userPrompt);

    // Extract content from response
    let outputText: string;
    if (typeof response.content === 'string') {
      outputText = response.content;
    } else if (Array.isArray(response.content)) {
      // Handle array of content blocks (from web search responses)
      const textBlock = response.content.find((block: any) => block.type === 'text');
      outputText = (textBlock?.text as string) || '';
    } else {
      outputText = JSON.stringify(response.content);
    }

    if (!outputText) {
      logger.error('Empty response from OpenAI');
      return [];
    }

    // Parse and return recommendations
    const recommendations = parseRecommendations(outputText);

    // Return up to 3 recommendations
    return recommendations.slice(0, 3);
  } catch (error) {
    logger.error('Error generating recommendations:', error);
    // Return empty array on error
    return [];
  }
}
