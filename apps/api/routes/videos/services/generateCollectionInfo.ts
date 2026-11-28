import { generateStructured } from '../../../lib/llm';
import { z } from 'zod';
import type { GeneratedCollectionInfo } from '../../videos/types';

// Zod schema for structured LLM output
export const CollectionInfoSchema = z.object({
  title: z.string().max(80),
  description: z.string().max(200)
});

/**
 * Generate collection title and description from video information
 * Model and sampling are configured centrally in lib/llm.ts (task: collectionInfo)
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

    return await generateStructured('collectionInfo', CollectionInfoSchema, prompt, { name: 'collection_info' });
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
