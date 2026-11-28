import { generateStructured } from '../../../lib/llm';
import type { VideoBreakdown, KeyTakeaway, LLMKeyTakeawaysResponse } from '../types';
import { LLMKeyTakeawaysSchema } from '../types';

/**
 * Generate 3-4 key takeaways from video breakdown
 *
 * Uses overall summary and topic information to identify the most important
 * learnings from the video.
 *
 * @param breakdown Source VideoBreakdown data
 * @param videoTitle Video title for context
 * @returns Array of 3-4 KeyTakeaway objects
 */
export async function generateKeyTakeaways(
  breakdown: VideoBreakdown,
  videoTitle: string
): Promise<KeyTakeaway[]> {

  // Prepare topic summaries (without full transcripts)
  const topicSummaries = breakdown.topics.map((topic) => ({
    topic: topic.topic,
    description: topic.description,
    chapterCount: topic.chapters.length,
    chapters: topic.chapters.map((ch) => ({
      title: ch.title,
      summary: ch.summary
    }))
  }));

  const prompt = `You are an educational content summarization expert. Generate compelling key takeaways from a video.

VIDEO: "${videoTitle}"

OVERALL SUMMARY:
${breakdown.overallSummary}

TOPICS:
${JSON.stringify(topicSummaries, null, 2)}

TASK:
Generate 3 key takeaways that capture the most important learnings from this video.

Each takeaway should have:
- title: Clear, short and engaging title (1-4 words, plain text)
- description: Array of 1-3 bullet points explaining the takeaway (written in Markdown with LaTeX math)

REQUIREMENTS:
- Focus on actionable insights and main concepts
- Each description point should be short 1-2 sentences
- Prioritize practical value and clarity
- Cover different aspects of the video content
- Make titles memorable and impactful
- **Use Markdown formatting in description points:**
  * Use **bold** for important terms and concepts
  * Use \`code\` for technical terms, variables, or code snippets
  * Use **INLINE LaTeX ONLY** for math expressions with single $ delimiters
  * Examples: "Arrays provide **constant-time** access with $O(1)$ complexity"
  * Examples: "Use $\\frac{a}{b}$ for fractions, $x^2$ for exponents"
  * **DO NOT use display math ($$...$$)** - only inline math ($...$)

OUTPUT FORMAT (JSON only):
{
  "keyTakeaways": [
    {
      "title": "Takeaway title",
      "description": ["Point with **Markdown** and $\\LaTeX$", "Point 2 with \`code\`", "Point 3"]
    }
  ]
}`;

  const validated = await generateStructured('keyTakeaways', LLMKeyTakeawaysSchema, prompt, { name: 'key_takeaways' });
  return validated.keyTakeaways;
}
