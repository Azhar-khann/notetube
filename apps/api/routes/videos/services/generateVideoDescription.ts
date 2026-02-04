import { ChatOpenAI } from '@langchain/openai';

/**
 * Generate a brief one-sentence description from video summary
 * Uses GPT-4o-mini to condense the full summary into a short description
 *
 * @param videoSummary Full video summary from breakdown
 * @returns One-sentence description (max 150 characters)
 * @throws Error if LLM fails or returns invalid description
 */
export async function generateVideoDescription(
  videoSummary: string
): Promise<string> {
  try {
    const llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'gpt-4o-mini',
      temperature: 0 // Deterministic output
    });

    const prompt = `You are an expert at writing concise, compelling video descriptions.

Full Video Summary:
${videoSummary}

Instructions:
- Create a single sentence that captures the essence of this video
- Maximum 150 characters (this is strict)
- Make it clear, informative, and engaging
- Focus on what the viewer will learn or gain
- No quotes or special formatting
- Just return the description text, nothing else

Your description:`;

    const response = await llm.invoke(prompt);
    const description = response.content.toString().trim();

    // Validate length
    if (description.length === 0) {
      throw new Error('LLM returned empty description');
    }

    return description;
    
  } catch (error) {
    console.error('Error generating video description:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Failed to generate video description');
  }
}
