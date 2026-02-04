import Anthropic from '@anthropic-ai/sdk';
import { RoadmapContent, roadmapContentSchema } from '../types';
import { z } from 'zod';
import logger from '../../../lib/logger';

/**
 * Build the system prompt for LLM roadmap generation
 */
function buildSystemPrompt(userPrompt: string): string {
  return `You are an expert learning path designer and educational content curator. Your task is to create a comprehensive, detailed structured learning roadmap based on the user's learning goal.

USER'S LEARNING GOAL:
"${userPrompt}"

TASK:
Create a detailed learning roadmap that includes:
1. A clear title (max 60 characters)
2. An engaging overview (2-3 sentences)
3. Prerequisites needed
4. Learning outcomes the user will achieve
5. List 6-12 specific skills the learner will acquire - **Keep each skill string CONCISE** - prefer brief, clear descriptions
6. Sequential topics progression roadmap with curated YouTube resources

CRITICAL REQUIREMENTS:

**YouTube Resource Recommendations:**
- For EACH topic, recommend 1-6 high-quality YouTube resources
- ALWAYS GIVE PREFERENCE TO PLAYLISTS OVER SINGLE VIDEOS
- NO SINGLE VIDEO RESOURCE ABOVE 4 HOURS
- if two resources of different type cover the same content, choose the playlist
- Make sure no two resources in the same topic cover the same content


**Topic Structure:**
- Create 6-12 sequential topics (ordered by learning progression)
- Each topic should have:
  - Clear name (what is being taught)
  - Overview (2-4 sentences explaining what this topic covers)
  - Duration estimate (e.g., "3-5 days", "1-2 weeks")
  - 1-4 curated YouTube resources


Details to include:
- Rating: 0-5 stars (be conservative - well-known channels: 4.5-5, others: 3.5-4.5)
- Duration: Realistic estimates (e.g., "≈ 3.5 h", "≈ 45 min", "≈ 8-10 h" for playlists)
- Type: "video" for single videos, "playlist" for playlists
- Channel: Name of the YouTube channel
- Overview: Max 140 characters - accurate description of what the resource covers



**Duration Estimates:**
- Topic durations should be realistic (days or weeks)
- Consider both watching time and practice time
- Total roadmap should span weeks to months depending on depth

OUTPUT FORMAT (JSON only, no markdown):
{
  "title": "string",
  "overview": "string",
  "prerequisites": ["string"],
  "learningOutcomes": ["string"],
  "skills": ["string"],
  "topics": [
    {
      "name": "string",
      "overview": "string",
      "duration": "string",
      "resources": [
        {
          "name": "string",
          "overview": "string",
          "link": "https://www.youtube.com/...",
          "rating": 4.5,
          "totalduration": "≈ 3 h",
          "channel": "string",
          "type": "video" | "playlist"
        }
      ]
    }
  ]
}

⚠️ CRITICAL ACCURACY CHECKLIST:
□ Resources actually exist on YouTube
□ Single video resources are under 4 hours
□ Each resource genuinely covers what its title and overview claims
□ No two resources that cover the same content in a topic
□ Resource is from the stated channel.

OUTPUT REQUIREMENTS:
- Return ONLY valid JSON (no markdown code blocks, no extra text)
- Conservative, accurate recommendations over ambitious suggestions
- Order topics logically so each builds on the last
- Make the roadmap practical and actionable

Generate the roadmap now:`;
}

/**
 * Parse and validate LLM response
 */
function parseRoadmapResponse(responseText: string): RoadmapContent {
  try {
    // Remove markdown code blocks if present
    let cleanedText = responseText
      .replace(/```json\s*/g, '')
      .replace(/```\s*/g, '')
      .trim();

    // Extract JSON from response
    const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.error('No JSON found in response. Full text:', responseText);
      throw new Error('No JSON found in response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate with Zod schema
    const validated = roadmapContentSchema.parse(parsed);

    // Additional validation: ensure at least one topic with resources
    if (validated.topics.length === 0) {
      throw new Error('Roadmap must have at least one topic');
    }

    const hasResources = validated.topics.some(
      topic => topic.resources.length > 0
    );
    if (!hasResources) {
      throw new Error('Roadmap must have at least one resource');
    }

    return validated;
  } catch (error) {
    logger.error('Error parsing roadmap response:', error);
    if (error instanceof z.ZodError) {
      logger.error('Validation errors:', JSON.stringify(error.issues, null, 2));
    }
    throw new Error('Invalid roadmap format from LLM');
  }
}

/**
 * Generate a learning roadmap using Claude Sonnet 4.5
 * @param userPrompt - User's learning goal/prompt
 * @returns Validated roadmap content ready for database insertion
 */
export async function generateRoadmap(
  userPrompt: string
): Promise<RoadmapContent> {

  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  try {
    logger.info('Generating roadmap with Claude Sonnet 4.5...');

    const systemPrompt = buildSystemPrompt(userPrompt);

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 8192,
      messages: [{ role: 'user', content: systemPrompt }],
    });

    const outputText = message.content[0].type === 'text' ? message.content[0].text : '';

    if (!outputText) {
      throw new Error('Empty response from Claude');
    }

    logger.info('Claude response received, parsing...');

    // Parse roadmap
    const roadmapData = parseRoadmapResponse(outputText);

    logger.info('Roadmap parsed:', {
      title: roadmapData.title,
      topics: roadmapData.topics.length,
      totalResources: roadmapData.topics.reduce((sum, t) => sum + t.resources.length, 0)
    });

    return roadmapData;
  } catch (error) {
    logger.error('Error generating roadmap:', error);
    throw new Error(
      'Failed to generate roadmap. ' +
      (error instanceof Error ? error.message : 'Please try again.')
    );
  }
}
