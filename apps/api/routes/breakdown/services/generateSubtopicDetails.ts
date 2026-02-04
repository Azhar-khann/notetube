import { ChatOpenAI } from '@langchain/openai';
import type { Chapter, LLMSubtopicDetails } from '../types';
import { LLMSubtopicDetailsSchema } from '../types';

/**
 * Generate comprehensive details for a single subtopic on-demand
 *
 * Uses the chapter's full transcript to create a detailed, comprehensive
 * explanation with no length limit. This is called only when the user
 * requests details for a specific subtopic AND the details are not already cached.
 *
 * @param chapter Chapter data with title, summary, and full transcript
 * @returns Detailed markdown explanation (comprehensive, 3-10+ paragraphs)
 */
export async function generateSubtopicDetails(chapter: Chapter): Promise<string> {
  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4.1-mini',
    temperature: 0.0 
  });

  const prompt = `You are an educational content expert. Create a comprehensive, detailed explanation of this video subtopic.

SUBTOPIC: "${chapter.title}"

SUMMARY:
${chapter.summary}

FULL TRANSCRIPT:
${chapter.transcript}

TASK:
Create a comprehensive and detailed explanation of this subtopic using the transcript as your primary source.

REQUIREMENTS:
- Be thorough and comprehensive - NO length limit
- Use the transcript to provide accurate, detailed explanations
- Include examples, explanations, and context from the transcript
- **DO NOT start with the chapter title or any top-level heading (# or ##) - the title is already displayed separately**
- Start directly with the content, using subsection headers (### or ####) if needed for organization
- Use markdown formatting for readability:
  - Use ### for subsection headers (NOT # or ##)
  - Use bullet points for lists
  - Use **bold** for emphasis
  - Use \`code\` for inline code or technical terms
  - Use code blocks (\`\`\`) for multi-line code examples if applicable
  - **Use LaTeX for mathematical expressions:**
    * Inline math: $expression$ (e.g., $x^2$, $\\frac{a}{b}$, $O(n)$)
    * Display math: $$expression$$ for standalone equations (e.g., $$E = mc^2$$, $$\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$$)
    * Use proper LaTeX syntax: $\\sqrt{x}$, $\\sum_{i=1}^{n}$, $\\Theta(n)$, etc.
    
- Organize content with clear sections (e.g., Overview, Key Concepts, Examples, etc.)
- Make it educational and easy to understand
- Focus on depth over brevity - this is meant to be a comprehensive resource

OUTPUT FORMAT:
Return ONLY the detailed explanation in markdown format. Do NOT wrap it in JSON or code blocks.
Do NOT include the chapter title as a heading - start directly with the content.
Just return the raw markdown text.`;

  const response = await llm.invoke(prompt);
  let details = response.content.toString().trim();

  // Only remove outer markdown wrapper if LLM mistakenly adds it
  // Check if entire response is wrapped in a single code block
  if (details.startsWith('```') && details.endsWith('```')) {
    const codeBlockMatch = details.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/);
    if (codeBlockMatch) {
      details = codeBlockMatch[1].trim();
    }
  }

  if (!details || details.length < 50) {
    console.error('Generated details too short for chapter:', chapter.title);
    console.error('Response content:', details);
    throw new Error(`Failed to generate adequate details for chapter: ${chapter.title}`);
  }

  return details;
}
