import { ChatOpenAI } from '@langchain/openai';
import { LLMEnhancedTitleAndOverviewSchema } from '../types';
import { fixLatexBackslashesInObject } from '../../../shared/utils/fixLatexBackslashes';
import logger from '../../../lib/logger';

/**
 * Enhance video title and overview for breakdown
 *
 * Takes raw YouTube title and source breakdown summary, then generates:
 * - Clear, informative, concise title (10-200 chars)
 * - Compelling overview targeting ~480 characters (soft target, no hard limit)
 *
 * Uses gpt-4.1-mini with temperature 0.2 for consistent enhancement.
 *
 * @param videoTitle Raw YouTube video title
 * @param overallSummary Source breakdown overall summary
 * @returns Enhanced title and overview
 */
export async function enhanceTitleAndOverview(
  videoTitle: string,
  overallSummary: string
): Promise<{ title: string; overview: string }> {
  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4.1-mini',
    temperature: 0.2 // Consistent but slightly creative
  });

  const prompt = `You are an expert educational content editor. Transform a YouTube video title and summary into polished, professional learning content.

ORIGINAL TITLE: "${videoTitle}"

ORIGINAL SUMMARY:
${overallSummary}

TASK:
1. Create an enhanced title:
  - **VERY Short and concise**
   - Professional educational tone
   - Target 10-35 characters

2. Create a compelling overview:
   - Aim for <=480 characters (soft target, quality over strict limit)
   - Distill the key learning outcomes and main topics
   - Use clear, concise language
   - Make every word count
   - Focus on value: what will learners learn?
   - **Use Markdown formatting for readability:**
     * Use **bold** for important terms and concepts
     * Use \`code\` for technical terms, variables, or code snippets
     * Use **LaTeX for mathematical expressions:**
       - Inline math: $expression$ (e.g., $O(n)$, $x^2$, $\\frac{a}{b}$)
       - Display math: $$expression$$ for standalone equations (e.g., $$E = mc^2$$)
     * Use proper LaTeX syntax with single backslashes: $\\sqrt{x}$, $$\\sum_{i=1}^{n} i$$

REQUIREMENTS:
- Title must be between 10-35 characters (plain text, no formatting)
- Overview should be concise (target <=480 chars, but can be longer if needed)
- Overview should use Markdown formatting (bold, code, inline/display LaTeX)
- Maintain factual accuracy from source content
- No marketing fluff or unnecessary adjectives

OUTPUT FORMAT (JSON only):
{
  "title": "Enhanced title here (plain text)",
  "overview": "Overview with **Markdown**, $inline LaTeX$, and $$display LaTeX$$ in <= 480 chars"
}`;

  const response = await llm.invoke(prompt);
  const content = response.content.toString().trim();

  // Parse JSON (follow pattern from enhanceMainTopic.ts)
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

    // Escape backslashes in LaTeX expressions before parsing
    jsonString = jsonString.replace(/\\/g, '\\\\');

    parsedResponse = JSON.parse(jsonString);

    // Fix doubled backslashes in LaTeX expressions
    parsedResponse = fixLatexBackslashesInObject(parsedResponse);
  } catch (parseError) {
    logger.error('Failed to parse enhanced title/overview:', content);
    throw new Error('Failed to parse enhanced title and overview');
  }

  const validated = LLMEnhancedTitleAndOverviewSchema.parse(parsedResponse);

  logger.info(`[enhanceTitleAndOverview] Title: ${videoTitle.length} → ${validated.title.length} chars`);
  logger.info(`[enhanceTitleAndOverview] Overview: ${overallSummary.length} → ${validated.overview.length} chars`);

  return validated;
}
