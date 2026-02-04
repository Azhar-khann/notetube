import { ChatOpenAI } from '@langchain/openai';
import type { Message } from '../types';
import type { VideoBreakdown } from '../../videos/types';
import logger from '../../../lib/logger';

/**
 * Select relevant topics using lightweight LLM
 * Returns indices of topics to include (0-based)
 */
export async function selectRelevantTopics(
  userMessage: string,
  conversationHistory: Message[],
  breakdown: VideoBreakdown
): Promise<number[]> {
  try {
    const llm = new ChatOpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      modelName: 'gpt-4.1-mini',
      temperature: 0  // Deterministic
    });

    const historyText = conversationHistory
      .map(msg => `${msg.isUserMessage ? 'User' : 'Assistant'}: ${msg.message}`)
      .join('\n\n');

    // Format topics WITHOUT transcripts (save tokens)
    const topicsMetadata = breakdown.topics.map((topic, idx) => {
      const chapterTitles = topic.chapters
        .map(ch => `- ${ch.title} (${formatTime(ch.startTime)} - ${formatTime(ch.endTime)})`)
        .join('\n');

      return `${idx}. Topic: "${topic.topic}"
Description: ${topic.description}
Chapters:
${chapterTitles}`;
    }).join('\n\n');

    const prompt = `You are a topic selection assistant. Select which topics are most relevant to the user's question.

**Video Overview:**
${breakdown.overallSummary}

**Available Topics:**
${topicsMetadata}

**Recent Conversation:**
${historyText}

**Current User Question:**
${userMessage}

**Task:**
Select the relevant topic indices (0-based):
- Select 0 topics if the user is asking for clarification about a previous response (not new video content)
- Select as many topics as needed to answer the user's question about video content
- Be precise - only select topics that are directly relevant

Respond with ONLY valid JSON:
{"selectedTopicIndices": [array of numbers], "reasoning": "brief explanation"}

Example: {"selectedTopicIndices": [0, 2], "reasoning": "Topics 0 and 2 cover X"}`;

    const response = await llm.invoke([{ role: 'user', content: prompt }]);

    // Parse and validate
    try {
      const parsed = JSON.parse(response.content.toString());
      const indices = parsed.selectedTopicIndices || [];

      const validIndices = indices.filter(
        (idx: number) => idx >= 0 && idx < breakdown.topics.length
      );

      logger.info(`Topic selection: ${validIndices.length} topics - ${parsed.reasoning}`);
      return validIndices;
    } catch (parseError) {
      logger.error('Parse error:', parseError);
      return [];  // Default: no topics
    }
  } catch (error) {
    logger.error('Topic selection error:', error);
    return [];  // Fail gracefully
  }
}

/**
 * Stream response with selected context
 */
export async function* streamChatResponse(
  userMessage: string,
  conversationHistory: Message[],
  breakdown: VideoBreakdown,
  selectedTopicIndices: number[]
): AsyncGenerator<string, void, unknown> {
  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-4.1-mini',
    temperature: 0.0
  });

  // Build context from selected topics (WITH transcripts)
  let topicsContext = '';
  if (selectedTopicIndices.length > 0) {
    const selectedTopics = selectedTopicIndices.map(idx => {
      const topic = breakdown.topics[idx];
      const chaptersText = topic.chapters.map(ch => {
        return `### ${ch.title} [${formatTime(ch.startTime)} - ${formatTime(ch.endTime)}]

${ch.summary}

**Transcript:**
${ch.transcript}`;
      }).join('\n\n');

      return `## Topic: ${topic.topic}

${topic.description}

${chaptersText}`;
    }).join('\n\n---\n\n');

    topicsContext = `

**Relevant Video Content:**

${selectedTopics}`;
  }

  const historyText = conversationHistory
    .map(msg => `${msg.isUserMessage ? 'User' : 'Assistant'}: ${msg.message}`)
    .join('\n\n');

  const userPrompt = `
**Video Summary:**
${breakdown.overallSummary}
${topicsContext}

**Previous Conversation:**
${historyText}

**Current User Question:**
${userMessage}

${selectedTopicIndices.length > 0
  ? 'Provide a clear explanation based on the video content.'
  : 'Respond based on conversation context.'}
`;

  const systemPrompt = `You are an expert educational AI assistant explaining video content.

**Goals:**
1. CONTEXT AWARENESS:
   - With video content: Focus on explaining transcripts and summaries
   - For follow-ups: Clarify previous explanations
   - Use video summary for overall context

2. ACADEMIC RIGOR:
   - Maintain high academic standards
   - Be precise and thorough

3. CONVERSATION CONTINUITY:
   - Recognize clarification vs. new content questions
   - Build on conversation history

**Formatting:**
1. Use KaTeX-compatible LaTeX:
   - Inline: $\\Omega$
   - Display: $$E = mc^2$$

2. Use markdown:
   - Bullet points, bold, tables
   - Code blocks with language
   - Horizontal rules (---) for sections

**Style:**
- Direct academic style
- Do NOT say "in the video" or "the speaker mentions"
- Focus on explaining concepts clearly

Goal: Ensure thorough understanding with natural conversation flow.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const stream = await llm.stream(messages);

  for await (const chunk of stream) {
    if (chunk.content) {
      yield chunk.content.toString();
    }
  }
}

/**
 * Format time helper
 */
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
