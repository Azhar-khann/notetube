import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import type { Transcript, VideoBreakdown, TopicWithChapters } from '../types';
import logger from '../../../lib/logger';

// Zod schemas for LLM output
const LLMChapterSchema = z.object({
  title: z.string(),
  startTime: z.number(),
  endTime: z.number(),
  summary: z.string()
});

const LLMTopicSchema = z.object({
  topic: z.string(),
  description: z.string(),
  chapters: z.array(LLMChapterSchema)
});

const LLMVideoBreakdownSchema = z.object({
  overallSummary: z.string(),
  topics: z.array(LLMTopicSchema)
});

// Constants
const TWO_HOUR_MS = 4 * 60 * 60 * 1000; // chunk threshold: 4 hours (name kept for now, renamed in model-config refactor)

/**
 * Chunk transcript into 1-hour segments based on timestamps
 */
function chunkTranscript(
  transcript: Transcript[],
  chunkDurationMs: number = TWO_HOUR_MS
): Transcript[][] {
  if (transcript.length === 0) return [];

  const chunks: Transcript[][] = [];
  let currentChunk: Transcript[] = [];
  let chunkStartMs = 0;

  for (const segment of transcript) {
    // If segment starts beyond current chunk boundary, start new chunk
    if (segment.startMs >= chunkStartMs + chunkDurationMs && currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = [];
      chunkStartMs = Math.floor(segment.startMs / chunkDurationMs) * chunkDurationMs;
    }
    currentChunk.push(segment);
  }

  // Add final chunk
  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Format transcript segments with timestamps for LLM
 */
function formatTranscript(transcript: Transcript[]): string {
  return transcript
    .map((segment) => {
      const totalSeconds = Math.floor(segment.startMs / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      const timestamp = `[${minutes}:${seconds.toString().padStart(2, '0')}]`;
      return `${timestamp} ${segment.text}`;
    })
    .join('\n');
}

/**
 * Extract all transcript segments that fall within a chapter's time range
 * @param transcript - Full video transcript array
 * @param startTimeSeconds - Chapter start time in seconds
 * @param endTimeSeconds - Chapter end time in seconds
 * @returns Formatted transcript string with [MM:SS] timestamps
 */
function extractChapterTranscript(
  transcript: Transcript[],
  startTimeSeconds: number,
  endTimeSeconds: number
): string {
  const startMs = startTimeSeconds * 1000;
  const endMs = endTimeSeconds * 1000;

  // Filter segments that overlap with chapter time range
  // Include segment if it starts before chapter ends AND ends after chapter starts
  const relevantSegments = transcript.filter((segment) => {
    return segment.startMs < endMs && segment.endMs > startMs;
  });

  if (relevantSegments.length === 0) {
    logger.warn(
      `No transcript segments found for time range ${startTimeSeconds}-${endTimeSeconds}s`
    );
    return '';
  }

  // Use existing formatTranscript() to maintain [MM:SS] format
  return formatTranscript(relevantSegments);
}

/**
 * Generate AI-powered video breakdown with chapters
 * Handles both short videos (<1 hour) and long videos (>1 hour) with chunking
 *
 * @param transcript Video transcript with timestamps in milliseconds
 * @param videoTitle YouTube video title
 * @param duration Total video duration in seconds
 * @returns VideoBreakdown with summary and chapters
 * @throws Error if LLM fails or returns invalid data
 */
export async function generateVideoBreakdown(
  transcript: Transcript[],
  videoTitle: string,
  duration: number
): Promise<VideoBreakdown> {
  try {
    const llm = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    // Calculate duration in milliseconds for chunking logic
    const durationMs = duration * 1000;

    // Check if video needs chunking (> 2 hours)
    if (durationMs <= TWO_HOUR_MS) {
      // Short video - process as single chunk
      const breakdown = await generateChunkBreakdown(
        transcript,
        videoTitle,
        0,
        1,
        null,
        llm,
        duration
      );
      return breakdown;
    }

    // Long video - chunk processing
    logger.info(`Video is ${Math.floor(duration / 60)} minutes, chunking into 2-hour segments...`);
    const chunks = chunkTranscript(transcript, TWO_HOUR_MS);
    logger.info(`Split into ${chunks.length} chunks`);

    const chunkBreakdowns: VideoBreakdown[] = [];
    let previousSummary: string | null = null;

    // Process each chunk sequentially (to maintain context)
    for (let i = 0; i < chunks.length; i++) {
      logger.info(`Processing chunk ${i + 1} of ${chunks.length}...`);

      const chunkBreakdown = await generateChunkBreakdown(
        chunks[i],
        videoTitle,
        i,
        chunks.length,
        previousSummary,
        llm,
        duration
      );

      chunkBreakdowns.push(chunkBreakdown);
      previousSummary = chunkBreakdown.overallSummary;
    }

    const finalBreakdown = combineChunkBreakdowns(chunkBreakdowns);
    logger.info(`Generated ${finalBreakdown.topics.length} topics with ${finalBreakdown.topics.reduce((sum, t) => sum + t.chapters.length, 0)} total chapters`);

    return finalBreakdown;
  } catch (error) {
    logger.error('Error generating video breakdown:', error);

    if (error instanceof z.ZodError) {
      throw new Error(
        `LLM returned invalid breakdown structure: ${error.message}`
      );
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Failed to generate video breakdown');
  }
}

/**
 * Generate breakdown for a single chunk of transcript
 */
async function generateChunkBreakdown(
  chunk: Transcript[],
  videoTitle: string,
  chunkIndex: number,
  totalChunks: number,
  previousSummary: string | null,
  llm: Anthropic,
  videoDuration: number
): Promise<VideoBreakdown> {
  const formattedTranscript = formatTranscript(chunk);
  const chunkStartSeconds = Math.floor(chunk[0].startMs / 1000);
  const chunkEndSeconds = Math.floor(chunk[chunk.length - 1].endMs / 1000);
  const chunkDurationMinutes = Math.floor((chunkEndSeconds - chunkStartSeconds) / 60);

  let contextInfo = '';
  let summaryInstruction = '';
  
  if (totalChunks > 1) {
    contextInfo = `\nCONTEXT: This is part ${chunkIndex + 1} of ${totalChunks} (covering ${Math.floor(chunkStartSeconds / 60)}-${Math.floor(chunkEndSeconds / 60)} minutes).`;

    if (previousSummary) {
      contextInfo += `\n\nOverall summary so far:\n${previousSummary}`;
      contextInfo += `\n\nIMPORTANT: Maintain continuity with the previous parts. Your topics and chapters should flow naturally from what came before.`;

      summaryInstruction = `Create an updated "overallSummary" that combines the previous overall summary with this segment's content. Build upon and expand the previous summary comprehensively.`;
    } else {
      summaryInstruction = `Create an "overallSummary" that provides a comprehensive overview of the main topics covered so far.`;
    }

    if (chunkIndex === totalChunks - 1) {
      contextInfo += `\n\nThis is the FINAL part - create a comprehensive overall summary that captures the entire video's content and key takeaways.`;
    }
  } else {
    summaryInstruction = `Create an "overallSummary" that provides a comprehensive overview of the video's content and key takeaways.`;
  }

  const videoDurationMinutes = Math.floor(videoDuration / 60);

  const prompt = `You are an expert educational content analyzer. Analyze this video transcript and create a structured detailed breakdown organized by TOPICS.

Video Information:
Title: "${videoTitle}"
Total Video Duration: ${videoDurationMinutes} minutes (${videoDuration} seconds)
Current Segment: ${chunkStartSeconds}s - ${chunkEndSeconds}s (~${chunkDurationMinutes} minutes)${contextInfo}

Transcript with Timestamps:
${formattedTranscript}

Instructions:
1. Identify the MAIN TOPICS covered in this video 
2. For each topic:
   - Create a clear topic name (3-6 words)
   - Write a description of what this topic covers
   - Break the topic into logical chapters based on subtopics or natural transitions
3. For each chapter within a topic:
   - Create a descriptive title (5-8 words max)
   - **Note start and end times in SECONDS**
   - Write a detailed summary of key points
4. ${summaryInstruction}

Guidelines:
- Topics should represent major themes or subject areas
- Chapters within topics should be substantial (typically 2+ minutes each)
- Times MUST be in SECONDS
${totalChunks > 1 ? '- Continue topic and chapter numbering naturally from previous parts' : ''}

CRITICAL COVERAGE REQUIREMENTS:
- Chapters MUST cover the ENTIRE video from start (0s) to end (${videoDuration}s)
- The first chapter MUST start at 0 seconds
- The final chapter MUST end at ${videoDuration} seconds
- There must be NO gaps between chapters - each chapter's startTime must equal the previous chapter's endTime
- ALL transcript content must be covered - do not skip or omit any portions

TOPIC ORGANIZATION REQUIREMENTS:
- Create multiple distinct topics - do NOT put too many chapters under a single topic
- Each topic should have 2-5 chapters maximum
- When a topic grows beyond 5 chapters, split it into more specific sub-topics
- Topics should represent clear thematic divisions in the content

Return ONLY valid JSON:
{
  "overallSummary": "Comprehensive summary of all content",
  "topics": [
    {
      "topic": "Main Topic Name",
      "description": "What this topic covers",
      "chapters": [
        {
          "title": "First chapter title",
          "startTime": 0,
          "endTime": 180,
          "summary": "Detailed chapter summary"
        },
        {
          "title": "Last chapter title",
          "startTime": ...,
          "endTime": ${videoDuration},
          "summary": "Final chapter - must end at video duration"
        }
      ]
    }
  ]
}`;

  const response = await llm.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 16000,
    temperature: 0,
    messages: [{ role: 'user', content: prompt }]
  });
  const content = response.content[0].type === 'text' ? response.content[0].text.trim() : '';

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
    parsedResponse = JSON.parse(jsonString);
  } catch (parseError) {
    logger.error('Failed to parse LLM response:', content);
    logger.error('Parse error:', parseError);
    throw new Error('LLM returned invalid JSON format');
  }

  const llmBreakdown = LLMVideoBreakdownSchema.parse(parsedResponse);

  // Add transcripts to chapters
  const topicsWithTranscripts: TopicWithChapters[] = llmBreakdown.topics.map((topic) => ({
    id: randomUUID(),      // Generate UUID for topic
    topic: topic.topic,
    description: topic.description,
    chapters: topic.chapters.map((chapter) => {
      const transcript = extractChapterTranscript(
        chunk,
        chapter.startTime,
        chapter.endTime
      );

      if (transcript.length === 0) {
        logger.warn(
          `Chapter "${chapter.title}" (${chapter.startTime}-${chapter.endTime}s) has no matching transcript segments`
        );
      }

      return {
        id: randomUUID(),  // Generate UUID for chapter
        ...chapter,
        transcript
      };
    })
  }));

  return {
    overallSummary: llmBreakdown.overallSummary,
    topics: topicsWithTranscripts
  };
}

/**
 * Combine multiple chunk breakdowns into a single result
 */
function combineChunkBreakdowns(
  chunkBreakdowns: VideoBreakdown[]
): VideoBreakdown {
  // Merge topics from all chunks
  const topicMap = new Map<string, TopicWithChapters>();
  
  for (const breakdown of chunkBreakdowns) {
    for (const topic of breakdown.topics) {
      if (topicMap.has(topic.topic)) {
        // Merge chapters into existing topic (preserve first topic's UUID)
        const existing = topicMap.get(topic.topic)!;
        existing.chapters.push(...topic.chapters);
      } else {
        // Add new topic (preserve its UUID)
        topicMap.set(topic.topic, {
          id: topic.id,
          topic: topic.topic,
          description: topic.description,
          chapters: [...topic.chapters]
        });
      }
    }
  }

  // Use the last chunk's overallSummary (which contains the full cumulative summary)
  const finalSummary = chunkBreakdowns[chunkBreakdowns.length - 1].overallSummary;

  return {
    overallSummary: finalSummary,
    topics: Array.from(topicMap.values())
  };
}
