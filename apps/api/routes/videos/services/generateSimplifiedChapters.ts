import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod';
import type { TopicWithChapters, Topic, SimplifiedChapter } from '../types';

// LLM response schema for simplified chapters
const LLMSimplifiedChapterSchema = z.object({
  timestamp: z.number(),
  title: z.string(),
  description: z.string(),
  duration: z.number()
});

const LLMTopicSchema = z.object({
  title: z.string(),
  description: z.string(),
  chapters: z.array(LLMSimplifiedChapterSchema)
});

const LLMSimplifiedBreakdownSchema = z.object({
  topics: z.array(LLMTopicSchema)
});

/**
 * Generate simplified chapters for UI navigation from full breakdown
 * 
 * Takes the detailed breakdown with topics and creates concise, user-friendly
 * chapter titles and descriptions suitable for video navigation UI.
 * 
 * @param topicsWithChapters - Full breakdown with topics and detailed chapters
 * @returns Simplified topics with concise chapters for UI
 */
export async function generateSimplifiedChapters(
  topicsWithChapters: TopicWithChapters[]
): Promise<Topic[]> {
  try {
    const llm = new ChatOpenAI({
      model: 'gpt-4.1-mini',
      temperature: 0,
      apiKey: process.env.OPENAI_API_KEY
    });

    // Prepare input data for LLM
    const topicsData = topicsWithChapters.map((topic) => ({
      topic: topic.topic,
      description: topic.description,
      chapters: topic.chapters.map((chapter) => ({
        title: chapter.title,
        startTime: chapter.startTime,
        endTime: chapter.endTime,
        summary: chapter.summary
      }))
    }));

    const prompt = `You are a content organization expert. Generate simplified, user-friendly chapter titles and descriptions for video navigation.

INPUT DATA:
${JSON.stringify(topicsData, null, 2)}

INSTRUCTIONS:
1. For each topic, maintain the same topic title
2. For topic description:
   - **If the description is longer than 170 characters, make it concise (ideally 150-170 characters max)**
   - If it's already 170 characters or less, keep it as is
3. For each chapter within a topic:
   - Create a CONCISE title (max 30 characters, capturing the core concept)
   - Write a BRIEF description (max 70 characters, explaining what's covered)
   - Use the same timestamp (convert from startTime in seconds to number)
   - Calculate duration as (endTime - startTime)

REQUIREMENTS:
- Titles should be clear and actionable (e.g., "Setting Up Python", "Understanding Loops")
- Descriptions should be informative but brief
- You can generate MORE chapters within a topic if it improves video organization and navigation
- **Feel free to split long chapters into smaller, more focused segments if beneficial**
- Aim for at least 3 chapters per topic (split if needed to meet this minimum)
- Use simple language suitable for quick scanning
- **Maintain the same topics (don't add or remove topics)**
- Timestamps and durations must be numbers (in seconds)

OUTPUT FORMAT (JSON):
{
  "topics": [
    {
      "title": "Topic Name",
      "description": "Topic description",
      "chapters": [
        {
          "timestamp": 120,
          "title": "Short Chapter Title",
          "description": "Brief chapter description",
          "duration": 180
        }
      ]
    }
  ]
}

Return ONLY valid JSON, no markdown formatting.`;

    const response = await llm.invoke(prompt);
    const content = response.content.toString().trim();

    // Parse JSON response
    let parsedResponse;
    try {
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      let jsonString = jsonMatch ? jsonMatch[1] : content;
      
      if (!jsonMatch) {
        const firstBrace = jsonString.indexOf('{');
        const lastBrace = jsonString.lastIndexOf('}');
        
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          jsonString = jsonString.substring(firstBrace, lastBrace + 1);
        }
      }
      
      jsonString = jsonString.trim();
      parsedResponse = JSON.parse(jsonString);
    } catch (parseError) {
      console.error('Failed to parse LLM response:', content);
      console.error('Parse error:', parseError);
      throw new Error('LLM returned invalid JSON format');
    }

    const llmResult = LLMSimplifiedBreakdownSchema.parse(parsedResponse);

    // Return the simplified topics
    return llmResult.topics;
  } catch (error) {
    console.error('Error generating simplified chapters:', error);

    if (error instanceof z.ZodError) {
      throw new Error(
        `LLM returned invalid simplified chapters structure: ${error.message}`
      );
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Failed to generate simplified chapters');
  }
}

