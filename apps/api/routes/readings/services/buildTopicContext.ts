import type { TopicWithChapters, TopicContext } from '../types';

const MAX_CHAPTER_CONTEXT = 1500; // chars per chapter
const MAX_TOTAL_CONTEXT = 6000;   // total context limit

/**
 * Build context string from topic chapters for LLM prompt
 * Limits content to prevent token overflow
 *
 * @param topic - TopicWithChapters from video breakdown
 * @returns TopicContext with formatted chapter information
 */
export function buildTopicContext(topic: TopicWithChapters): TopicContext {
  const chaptersContext = topic.chapters
    .map(ch => {
      // Use summary primarily, add transcript excerpt for additional context
      const transcriptExcerpt = ch.transcript
        ? ch.transcript.slice(0, MAX_CHAPTER_CONTEXT)
        : '';

      return `Chapter: ${ch.title}
Summary: ${ch.summary}
${transcriptExcerpt ? `Key Content: ${transcriptExcerpt}` : ''}`;
    })
    .join('\n\n');

  // Limit total context to prevent token overflow
  const limitedContext = chaptersContext.length > MAX_TOTAL_CONTEXT
    ? chaptersContext.slice(0, MAX_TOTAL_CONTEXT) + '...'
    : chaptersContext;

  return {
    topic: topic.topic,
    description: topic.description,
    chaptersContext: limitedContext
  };
}
