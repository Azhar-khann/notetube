import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod';
import type { GeneratedCollectionInfo } from '../../videos/types';

// Zod schema for structured LLM output
const CollectionInfoSchema = z.object({
  title: z.string().max(80),
  description: z.string().max(200)
});

/**
 * Generate collection title and description from video information
 * Uses GPT-4o-mini with creative temperature to create appealing collection metadata
 *
 * @param videoTitle YouTube video title
 * @param videoDescription YouTube video description
 * @returns Collection title (max 80 chars) and description (max 200 chars)
 */
export async function generateCollectionInfo(
  videoTitle: string,
  videoDescription: string
): Promise<GeneratedCollectionInfo> {
  try {
    const llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'gpt-4o-mini',
      temperature: 0.3 // Slightly creative but consistent
    });

    const prompt = `You are an expert at creating compelling learning collection titles and descriptions.

Video Information:
Title: "${videoTitle}"
Description: "${videoDescription}"

Instructions:
1. Create a collection title that:
   - Captures the main learning topic or theme
   - Is clear and descriptive (not clickbait)
   - Maximum 80 characters
   - Should work for a collection that might contain similar videos

2. Create a collection description that:
   - Explains what learners will gain from this collection
   - Is informative and engaging
   - Maximum 200 characters
   - Focus on learning outcomes

Return your response in the following JSON structure:
{
  "title": "Collection title here",
  "description": "Collection description here"
}`;

    const response = await llm.invoke(prompt);
    const content = response.content.toString().trim();

    // Parse JSON response
    let parsedResponse;
    try {
      // Try to extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      const jsonString = jsonMatch ? jsonMatch[1] : content;
      parsedResponse = JSON.parse(jsonString);
    } catch (parseError) {
      console.warn('Failed to parse LLM response, using fallback:', content);
      // Fallback: use video title
      return {
        title: videoTitle.substring(0, 80),
        description:
          'A learning collection based on educational video content.'.substring(
            0,
            200
          )
      };
    }

    // Validate with Zod schema
    try {
      const validatedInfo = CollectionInfoSchema.parse(parsedResponse);
      return validatedInfo;
    } catch (validationError) {
      console.warn('LLM response failed validation, using fallback');
      // Fallback: use video title
      return {
        title: videoTitle.substring(0, 80),
        description:
          'A learning collection based on educational video content.'.substring(
            0,
            200
          )
      };
    }
  } catch (error) {
    console.error('Error generating collection info:', error);

    // Fallback: use video title (this service should not fail)
    return {
      title: videoTitle.substring(0, 80),
      description:
        'A learning collection based on educational video content.'.substring(
          0,
          200
        )
    };
  }
}
