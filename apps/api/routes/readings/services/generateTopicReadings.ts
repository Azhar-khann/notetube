import { ChatOpenAI } from '@langchain/openai';
import type { TopicContext, LLMTopicReadings } from '../types';
import { LLMTopicReadingsSchema } from '../types';
import logger from '../../../lib/logger';

/**
 * Search for 3-5 readings for a single topic using web_search_preview
 *
 * Uses OpenAI's built-in web search capability to find real, accessible URLs
 * for complementary readings that extend the video topic's content.
 *
 * @param topicContext - Context about the topic from video breakdown
 * @param videoTitle - Original video title for context
 * @param overallSummary - Video's overall summary for broader context
 * @returns LLMTopicReadings with description and 3-5 readings
 */
export async function generateTopicReadings(
  topicContext: TopicContext,
  videoTitle: string,
  overallSummary: string
): Promise<LLMTopicReadings> {
  const startTime = Date.now();

  // Create LLM with web search capability
  const llm = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-4.1',
  }).bindTools([{ type: 'web_search_preview' }]);

  const prompt = `You are an educational content curator finding complementary readings for a video lesson.

VIDEO CONTEXT:
Title: "${videoTitle}"
Overall Summary: "${overallSummary}"

TOPIC TO FIND READINGS FOR:
Topic: "${topicContext.topic}"
Description: "${topicContext.description}"

CONTENT COVERED IN VIDEO:
${topicContext.chaptersContext}

TASK:
Use web search to find 1-4 high-quality READING MATERIALS (articles, documentation, blog posts) that complement this video topic.

SELECTION PRIORITY:
Choose readings based on HOW WELL THE TOPIC IS EXPLAINED, not source reputation. A clear, thorough blog post is better than a reputable site with shallow coverage. Prioritize:
1. Depth and clarity of explanation
2. Practical examples and illustrations
3. Comprehensive coverage of the topic

The readings should:
1. Either provide explanation of said topic or extend learning beyond what the video covers
2. Provide different perspectives or deeper dives
3. Can include any source type as long as it explains the topic well:
   - Documentation (official docs, tutorials, reference materials)
   - Academic/Educational (university resources, research summaries, educational sites)
   - Blog posts (quality technical blogs, Medium articles, dev.to posts)

CRITICAL URL REQUIREMENTS:
- ONLY use URLs that appear in your web search results - NEVER fabricate or guess URLs
- URLs must be publicly accessible WITHOUT requiring login, subscription, or paywall
- The linked page must discuss the topic IN DETAIL (not just mention it briefly)
- STRICTLY NO VIDEOS: Do not include YouTube, Vimeo, or any video content - only text-based reading materials
- Verify each URL is a real, working link from your search results

RETURN JSON FORMAT:
{
  "description": "A 1-2 sentence description of how these readings complement the video topic (max 300 chars)",
  "readings": [
    {
      "title": "Article or resource title",
      "url": "https://actual-url-from-search.com/path",
      "source": "Website or publication name",
      "readMinutes": 5,
      "excerpt": "A 2-3 sentence excerpt or summary explaining what this reading covers and why it's valuable (50-150 words)",
      "tags": ["tag1", "tag2", "tag3"], // exactly 3 tags
      "sourceAuthority": "high",
      "authorCredentials": "Author name and credentials if available",
      "learningOutcomes": ["What reader will learn 1", "What reader will learn 2", "What reader will learn 3"]
    }
  ]
}

SOURCE AUTHORITY LABELS (for categorization only - does NOT affect selection priority):
- "high": Official documentation, .edu sites, peer-reviewed content, reputable tech companies
- "medium": Well-known blogs, established tutorial sites
- "unknown": Personal blogs, newer sites
Note: A reading with "unknown" authority but excellent explanation should be preferred over "high" authority with poor explanation.

REQUIREMENTS:
1. Return 1-4 readings per topic
2. All URLs MUST come directly from your web search results - never invent URLs
3. NO videos allowed - only articles, documentation, and written content
4. URLs must be publicly accessible (no login/paywall required)
5. Content must substantively cover the topic (not just a passing mention)
6. Estimate read time based on content length (assume 200 words/minute)
7. Learning outcomes should be specific and actionable
8. Prioritize recent, up-to-date content when available

Return ONLY valid JSON, no markdown code blocks or additional text.`;

  try {
    const response = await llm.invoke(prompt);

    // Extract text content from response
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
      throw new Error('Empty response from LLM');
    }

    // Parse and validate JSON response
    const jsonMatch = outputText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    let jsonString = jsonMatch ? jsonMatch[1] : outputText;

    // Try to extract JSON if not in code block
    if (!jsonMatch) {
      const firstBrace = jsonString.indexOf('{');
      const lastBrace = jsonString.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        jsonString = jsonString.substring(firstBrace, lastBrace + 1);
      }
    }

    const parsed = JSON.parse(jsonString.trim());
    const validated = LLMTopicReadingsSchema.parse(parsed);

    const duration = Date.now() - startTime;
    logger.info(
      `[generateTopicReadings] Found ${validated.readings.length} readings for "${topicContext.topic}" in ${duration}ms`
    );

    return validated;
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(
      `[generateTopicReadings] Failed for topic "${topicContext.topic}" after ${duration}ms:`,
      error
    );

    // Re-throw with context
    if (error instanceof Error) {
      throw new Error(`Failed to generate readings for topic "${topicContext.topic}": ${error.message}`);
    }
    throw new Error(`Failed to generate readings for topic "${topicContext.topic}"`);
  }
}
