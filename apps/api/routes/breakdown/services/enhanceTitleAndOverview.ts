import { generateStructured } from '../../../lib/llm';
import { LLMEnhancedTitleAndOverviewSchema } from '../types';
import logger from '../../../lib/logger';

/**
 * Enhance video title and overview for breakdown
 *
 * Takes raw YouTube title and source breakdown summary, then generates:
 * - Clear, informative, concise title (10-200 chars)
 * - Compelling overview targeting ~480 characters (soft target, no hard limit)
 *
 * Model and sampling are configured centrally in lib/llm.ts (task: titleAndOverview).
 *
 * @param videoTitle Raw YouTube video title
 * @param overallSummary Source breakdown overall summary
 * @returns Enhanced title and overview
 */
export async function enhanceTitleAndOverview(
  videoTitle: string,
  overallSummary: string
): Promise<{ title: string; overview: string }> {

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

  const validated = await generateStructured('titleAndOverview', LLMEnhancedTitleAndOverviewSchema, prompt, { name: 'title_and_overview' });

  logger.info(`[enhanceTitleAndOverview] Title: ${videoTitle.length} → ${validated.title.length} chars`);
  logger.info(`[enhanceTitleAndOverview] Overview: ${overallSummary.length} → ${validated.overview.length} chars`);

  return validated;
}
