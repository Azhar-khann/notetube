import { ChatOpenAI } from '@langchain/openai';
import type { TopicWithChapters, QuizTopicInternal, QuestionWithCorrectAnswer } from '../types';
import { LLMTopicQuestionsSchema } from '../types';
import { randomizeAnswerPositions } from './randomizeAnswers';
import { escapeLatexForJson, fixLatexBackslashesInObject } from '../../../shared/utils/fixLatexBackslashes';
import logger from '../../../lib/logger';

/**
 * Generate 2-5 quiz questions for a single topic using its chapters
 *
 * Uses chapter transcripts and summaries as context for LLM
 * Each question has 4 multiple-choice options with plausible distractors
 * Answer positions are randomized to prevent predictable patterns
 *
 * @param topic Topic with chapters (from VideoBreakdown)
 * @returns QuizTopicInternal with generated questions
 */
export async function generateTopicQuestions(
  topic: TopicWithChapters
): Promise<QuizTopicInternal> {
  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4.1-mini',
    temperature: 0 // Slight creativity for variety
  });

  // Prepare context from chapters (limit to prevent token overflow)
  const chaptersContext = topic.chapters
    .map((ch) => {
      const transcriptExcerpt = ch.transcript.slice(0, 1500); // Limit per chapter
      return `Chapter: ${ch.title}
Summary: ${ch.summary}
Transcript Excerpt: ${transcriptExcerpt}`;
    })
    .join('\n\n');

  // Limit total context to 8000 chars
  const MAX_CONTEXT_LENGTH = 8000;
  const contextToUse =
    chaptersContext.length > MAX_CONTEXT_LENGTH
      ? chaptersContext.slice(0, MAX_CONTEXT_LENGTH) + '...'
      : chaptersContext;

  const prompt = `You are an expert educational quiz generator.

TOPIC: "${topic.topic}"
DESCRIPTION: "${topic.description}"

CONTEXT:
${contextToUse}

TASK:
Generate 1-5 challenging multiple-choice questions for this topic.


QUESTION DESIGN PRINCIPLES:
1. **Test conceptual understanding, not memorization**
2. Include plausible distractors that address common misconceptions
3. Cover different aspects of the topic
4. Vary difficulty levels within the set

CRITICAL REQUIREMENTS - READ CAREFULLY:
⚠️ NUMBER OF QUESTIONS:
- Simple topics (basic definitions, single concepts): Generate ONLY 1-2 questions
- Moderate topics (multiple related concepts): Generate 2-3 questions
- Complex topics (deep theoretical concepts, multiple interconnected ideas): Generate 4-5 questions
- DO NOT force multiple questions if the topic doesn't warrant it
- QUALITY OVER QUANTITY - fewer good questions are better than many mediocre ones


FORMATTING REQUIREMENTS:
- Use **bold** for important terms and concepts
- Use \`code\` for technical terms, variables, function names, or code snippets
- Use inline LaTeX for math: $x^2$, $\\frac{a}{b}$, $\\vec{v}$
- DO NOT use display LaTeX ($$...$$)
- Each question has EXACTLY 4 choices

ANSWER INDEX:
- correctAnswer is the 0-BASED index of the correct choice (0, 1, 2, or 3 ONLY)
- Index 0 = first choice, Index 1 = second choice, Index 2 = third choice, Index 3 = fourth choice
- NEVER use 4 or higher - maximum valid value is 3

RETURN ONLY JSON:
{
  "questions": [
    {
      "question": "Question text with **Markdown** and $\\LaTeX$",
      "choices": [
        "Choice A with **emphasis**",
        "Choice B with $math$",
        "Choice C",
        "Choice D (this is the correct answer)"
      ],
      "correctAnswer": 3
    }
  ]
}`;

  const response = await llm.invoke(prompt);
  const content = response.content.toString().trim();

  // Parse JSON (following pattern from breakdown services)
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

    // Escape backslashes in LaTeX expressions only (preserves valid JSON escapes like \")
    jsonString = escapeLatexForJson(jsonString);

    parsedResponse = JSON.parse(jsonString);

    // Fix doubled backslashes in LaTeX expressions
    parsedResponse = fixLatexBackslashesInObject(parsedResponse);

    // Normalize correctAnswer values (handle 1-based indexing from LLM)
    if (parsedResponse.questions && Array.isArray(parsedResponse.questions)) {
      parsedResponse.questions = parsedResponse.questions.map((q: { correctAnswer?: number }) => {
        if (typeof q.correctAnswer === 'number' && (q.correctAnswer < 0 || q.correctAnswer > 3)) {
          // LLM likely returned 1-based index (4 means 4th choice = index 3)
          const corrected = Math.max(0, Math.min(3, q.correctAnswer > 3 ? q.correctAnswer - 1 : q.correctAnswer));
          logger.warn(
            `[generateTopicQuestions] LLM returned out-of-range correctAnswer=${q.correctAnswer}, normalized to ${corrected}`
          );
          return { ...q, correctAnswer: corrected };
        }
        return q;
      });
    }
  } catch (parseError) {
    logger.error(`Failed to parse questions for topic: "${topic.topic}"`, content);
    throw new Error(`Failed to parse questions for topic: ${topic.topic}`);
  }

  // Validate with Zod
  const validated = LLMTopicQuestionsSchema.parse(parsedResponse);

  // Convert LLM format to internal format with proper structure
  const questions: QuestionWithCorrectAnswer[] = validated.questions.map((q) => ({
    id: 0, // Will be assigned later in Phase 2
    question: q.question,
    choices: q.choices.map((choice, choiceIdx) => ({
      choiceIndex: choiceIdx,
      choice
    })),
    correctAnswer: q.correctAnswer,
    userAnswer: null
  }));

  // Randomize answer positions for each question
  const randomizedQuestions = questions.map(randomizeAnswerPositions);

  logger.info(
    `[generateTopicQuestions] Generated ${randomizedQuestions.length} questions for topic: "${topic.topic}"`
  );

  return {
    name: topic.topic,
    questions: randomizedQuestions
  };
}
