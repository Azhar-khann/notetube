import { ChatOpenAI } from '@langchain/openai';
import type { TopicWithChapters, MainTopic, LLMTopicEnhancement } from '../types';
import { LLMTopicEnhancementSchema } from '../types';
import { escapeLatexForJson, fixLatexBackslashesInObject } from '../../../shared/utils/fixLatexBackslashes';

/**
 * Format seconds to timestamp string (MM:SS)
 */
function formatTimestamp(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Calculate duration string from seconds
 */
function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes}min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  return remainingMins > 0 ? `${hours}h ${remainingMins}min` : `${hours}h`;
}

/**
 * Enhance a single main topic with LLM-generated content (WITHOUT details field)
 *
 * Generates:
 * - Concise topic description (max 215 chars)
 * - Enhanced subtopics with keyPoints and tags (NO details)
 *
 * @param topic TopicWithChapters from source breakdown
 * @returns MainTopic with enhanced content (subtopics without details)
 */
export async function enhanceMainTopic(topic: TopicWithChapters): Promise<MainTopic> {
  try {
    const llm = new ChatOpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      model: 'gpt-4.1-mini',
      temperature: 0
     
    });

    // Calculate total topic duration
    const topicDuration = topic.chapters.reduce(
      (sum, ch) => sum + (ch.endTime - ch.startTime),
      0
    );

    // Prepare chapter data for LLM (without transcripts for this step)
    const chaptersData = topic.chapters.map((ch) => ({
      title: ch.title,
      summary: ch.summary,
      startTime: ch.startTime,
      endTime: ch.endTime,
      duration: ch.endTime - ch.startTime
    }));

    const prompt = `You are an educational content enhancement expert. Transform video chapter data into rich, frontend-ready subtopics.

TOPIC: "${topic.topic}"
TOPIC DESCRIPTION: "${topic.description}"

CHAPTERS:
${JSON.stringify(chaptersData, null, 2)}

TASK:
1. Rewrite the topic description to be compelling and concise (MAX 215 characters)
   - Focus on what learners will gain
   - Make it engaging and informative
   - Must not exceed 215 characters
   - **Write in PLAIN TEXT only - NO Markdown formatting**

2. For EACH chapter, create an enhanced subtopic:
   - description: SHORT, DIRECT explanation (max 175 chars) - explain WHAT it is or WHAT it does
     * Use **Markdown** for emphasis (e.g., **bold** for key terms)
   - keyPoints: Array of 3 key learning points (bullet-point style, concise)
     * Use **Markdown** formatting (bold for emphasis, inline code with backticks, math with $)
     * Examples: "Represents quantities like **velocity**, **force**, **displacement**"
     * Examples: "Written as coordinates $(x, y)$ or $(x, y, z)$"
   - tags: Array of 3 relevant tags/keywords (lowercase, single words or short phrases)

DESCRIPTION STYLE - Direct explanation of the main concept with Markdown emphasis:

✗ WRONG: "Explains the Word-RAM model where arrays use contiguous memory enabling constant-time get and set operations via address arithmetic."
✓ CORRECT: "The **Word-RAM model** is where arrays use contiguous memory enabling **constant-time** get and set operations via address arithmetic."

  ✗ WRONG: "This section covers multiplying vectors by numbers to change their magnitude."
  ✓ CORRECT: "**Scalar multiplication** changes a vector's magnitude by multiplying each component by a number."

✗ WRONG: "Explores the fundamental concept of vectors and their properties."
✓ CORRECT: "A vector is a mathematical object with both **magnitude** and **direction**, unlike scalars which only have magnitude."

MARKDOWN FORMATTING RULES:
- Use **bold** for important terms and concepts
- Use \`code\` for technical terms, variables, or code snippets
- Use **INLINE LaTeX ONLY** for mathematical expressions wrapped in single $ delimiters
  * Inline math: $expression$ (e.g., $(x, y)$, $\\vec{v}$, $E = mc^2$)
  * Use proper LaTeX syntax: $\\frac{a}{b}$, $\\sqrt{x}$, $x^2$, $\\sum_{i=1}^{n}$, $\\Theta(n)$
  * **DO NOT use display math ($$...$$)** - only use inline math ($...$)
- Keep formatting minimal and purposeful - only emphasize key concepts

KEY RULE: Start with WHAT it IS or WHAT it DOES, not "explains", "covers", "discusses", "explores"

REQUIREMENTS:
- **Topic description MUST be PLAIN TEXT (no Markdown) and ≤ 215 characters**
- Subtopic descriptions MUST be ≤ 175 characters (including Markdown syntax)
- Subtopic description: ONE sentence, direct, explains the main concept
- Key points should be actionable and specific with Markdown formatting
- Tags should be relevant for search/navigation (3 tags)
- Maintain the same number and order of subtopics as chapters
- DO NOT include a details field - that will be generated separately
- **ONLY use inline LaTeX ($...$), NEVER use display LaTeX ($$...$$)**

OUTPUT FORMAT (JSON only): 
{
  "description": "Plain text topic description (max 215 chars, NO Markdown)",
  "subtopics": [
    {
      "title": "Chapter title",
      "description": "short explanation of main concept with **Markdown** (max 175 chars)",
      "keyPoints": ["Point with **bold** and $\\LaTeX$", "Point 2 with \`code\`", "Point 3"],
      "tags": ["tag1", "tag2", "tag3"]
    }
  ]
}`;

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
      
      // Escape backslashes only inside LaTeX $...$ delimiters before parsing
      // This preserves JSON structural escapes like \" while fixing LaTeX like $\Theta(n)$
      jsonString = escapeLatexForJson(jsonString);

      parsedResponse = JSON.parse(jsonString);

      // Fix doubled backslashes in LaTeX expressions
      parsedResponse = fixLatexBackslashesInObject(parsedResponse);
    } catch (parseError) {
      console.error(`[enhanceMainTopic] Failed to parse LLM response for topic: "${topic.topic}"`);
      console.error('[enhanceMainTopic] Response content:', content);
      console.error('[enhanceMainTopic] Parse error:', parseError);
      throw new Error(`Failed to parse enhancement for topic: ${topic.topic}`);
    }

    // Validate with Zod
    let validated: LLMTopicEnhancement;
    try {
      validated = LLMTopicEnhancementSchema.parse(parsedResponse);
    } catch (validationError) {
      console.error(`[enhanceMainTopic] Validation failed for topic: "${topic.topic}"`);
      console.error('[enhanceMainTopic] Parsed response:', parsedResponse);
      console.error('[enhanceMainTopic] Validation error:', validationError);
      throw new Error(`Invalid response format for topic: ${topic.topic}`);
    }

    // Build MainTopic with enhanced data (without details)
    const mainTopic: MainTopic = {
      name: topic.topic,
      description: validated.description,
      duration: topicDuration,
      subtopics: topic.chapters.map((chapter, idx) => {
        const enhanced = validated.subtopics[idx];

        return {
          id: chapter.id,
          title: chapter.title,
          description: enhanced.description,
          timestamp: formatTimestamp(chapter.startTime),
          duration: formatDuration(chapter.endTime - chapter.startTime),
          keyPoints: enhanced.keyPoints,
          tags: enhanced.tags,
          details: ''
        };
      })
    };

    return mainTopic;
  } catch (error) {
    console.error(`[enhanceMainTopic] Error enhancing topic "${topic.topic}":`, error);
    throw error;
  }
}
