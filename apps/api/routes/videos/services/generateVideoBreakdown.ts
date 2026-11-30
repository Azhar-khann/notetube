import { generateStructured } from '../../../lib/llm';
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

export const LLMVideoBreakdownSchema = z.object({
  overallSummary: z.string(),
  topics: z.array(LLMTopicSchema)
});

// Constants
const CHUNK_DURATION_MS = 2 * 60 * 60 * 1000; // videos longer than this are processed in 2-hour chunks

/**
 * Chunk transcript into 1-hour segments based on timestamps
 */
function chunkTranscript(
  transcript: Transcript[],
  chunkDurationMs: number = CHUNK_DURATION_MS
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

interface TimeRange {
  start: number; // seconds
  end: number;
}

/**
 * The part of the video each chunk covers, in seconds: consecutive ranges from
 * 0 to the video's end, split where each chunk's transcript ends.
 */
function chunkRanges(chunks: Transcript[][], duration: number): TimeRange[] {
  const ranges: TimeRange[] = [];
  chunks.forEach((chunk, i) => {
    const start = i === 0 ? 0 : ranges[i - 1].end;
    const end = i === chunks.length - 1 ? duration : Math.max(start, Math.floor(chunk[chunk.length - 1].endMs / 1000));
    ranges.push({ start, end });
  });
  return ranges;
}

/** True for a chapter with valid times that overlaps the range. */
function overlapsRange(chapter: { startTime: number; endTime: number }, range: TimeRange): boolean {
  const { startTime, endTime } = chapter;
  return Number.isFinite(startTime) && Number.isFinite(endTime) && startTime < endTime && endTime > range.start && startTime < range.end;
}

/**
 * The breakdown schema for one chunk. A reply with no chapter inside the chunk's
 * range fails validation, so generateStructured's corrective retry tells the
 * model the range it must cover. (The JSON Schema sent to OpenAI is unchanged.)
 */
function breakdownSchemaFor(range: TimeRange) {
  return LLMVideoBreakdownSchema.refine(
    (breakdown) => breakdown.topics.some((topic) => topic.chapters.some((chapter) => overlapsRange(chapter, range))),
    { message: `No chapter falls inside ${range.start}s-${range.end}s. The chapters must cover exactly ${range.start}s to ${range.end}s, with times in seconds.` }
  );
}

/**
 * Make one chunk's chapters cover its time range exactly, as a safety net after
 * generation: drop chapters outside the range (or inside an earlier chapter),
 * clip the rest to it, and make each chapter start where the previous one ends,
 * the first at the range start and the last at the range end. Topics left with
 * no chapters are dropped. Returns new objects; the input is not changed.
 */
export function repairChapterBoundaries<C extends { startTime: number; endTime: number }, T extends { chapters: C[] }>(
  topics: T[],
  range: TimeRange
): { topics: T[]; dropped: number; moved: number } {
  const copies = topics.map((t) => ({ ...t, chapters: t.chapters.map((c) => ({ ...c })) }));
  const all = copies.flatMap((t) => t.chapters);
  const inRange = all
    .filter((c) => overlapsRange(c, range))
    .sort((a, b) => a.startTime - b.startTime || a.endTime - b.endTime);

  let moved = 0;
  const kept = new Set<C>();
  let previousEnd = range.start;
  for (const c of inRange) {
    const end = Math.min(c.endTime, range.end);
    if (end <= previousEnd) continue; // inside the previous chapter
    if (c.startTime !== previousEnd) { c.startTime = previousEnd; moved++; }
    if (c.endTime !== end) { c.endTime = end; moved++; }
    previousEnd = end;
    kept.add(c);
  }
  const last = inRange.filter((c) => kept.has(c)).pop();
  if (last && last.endTime !== range.end) { last.endTime = range.end; moved++; }

  const repaired = copies
    .map((t) => ({ ...t, chapters: t.chapters.filter((c) => kept.has(c)).sort((a, b) => a.startTime - b.startTime) }))
    .filter((t) => t.chapters.length > 0);
  return { topics: repaired as T[], dropped: all.length - kept.size, moved };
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
    // Calculate duration in milliseconds for chunking logic
    const durationMs = duration * 1000;

    // Check if video needs chunking (> 2 hours)
    if (durationMs <= CHUNK_DURATION_MS) {
      // Short video - process as single chunk
      const breakdown = await generateChunkBreakdown(
        transcript,
        videoTitle,
        0,
        1,
        null,
        duration,
        { start: 0, end: duration }
      );
      return breakdown;
    }

    // Long video - chunk processing
    logger.info(`Video is ${Math.floor(duration / 60)} minutes, chunking into 2-hour segments...`);
    const chunks = chunkTranscript(transcript, CHUNK_DURATION_MS);
    const ranges = chunkRanges(chunks, duration);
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
        duration,
        ranges[i]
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
  videoDuration: number,
  range: TimeRange
): Promise<VideoBreakdown> {
  const formattedTranscript = formatTranscript(chunk);
  const multiPart = totalChunks > 1;
  // A part of a long video covers exactly its own range; a single-chunk video keeps the original prompt.
  const chunkStartSeconds = multiPart ? range.start : Math.floor(chunk[0].startMs / 1000);
  const chunkEndSeconds = multiPart ? range.end : Math.floor(chunk[chunk.length - 1].endMs / 1000);
  const chunkDurationMinutes = Math.floor((chunkEndSeconds - chunkStartSeconds) / 60);
  const isLastPart = chunkIndex === totalChunks - 1;

  let contextInfo = '';
  let summaryInstruction = '';

  if (multiPart) {
    contextInfo = `\nCONTEXT: This is part ${chunkIndex + 1} of ${totalChunks} (covering ${Math.floor(chunkStartSeconds / 60)}-${Math.floor(chunkEndSeconds / 60)} minutes).`;

    if (previousSummary) {
      contextInfo += `\n\nOverall summary so far:\n${previousSummary}`;
      contextInfo += `\n\nIMPORTANT: Maintain continuity with the previous parts. Your topics and chapters should flow naturally from what came before.`;

      summaryInstruction = `Create an updated "overallSummary" that combines the previous overall summary with this segment's content. Build upon and expand the previous summary comprehensively.`;
    } else {
      summaryInstruction = `Create an "overallSummary" that provides a comprehensive overview of the main topics covered so far.`;
    }

    if (isLastPart) {
      contextInfo += `\n\nThis is the FINAL part - create a comprehensive overall summary that captures the entire video's content and key takeaways.`;
    } else {
      summaryInstruction += ` The video continues after this part, so do not say that the video or its transcript ends at ${chunkEndSeconds}s, and do not describe the rest of the video as missing.`;
    }
  } else {
    summaryInstruction = `Create an "overallSummary" that provides a comprehensive overview of the video's content and key takeaways.`;
  }

  const videoDurationMinutes = Math.floor(videoDuration / 60);

  const coverageRequirements = multiPart
    ? `- This part covers ${range.start}s to ${range.end}s of the video. Create chapters for this part only: the other parts are broken down separately
- The first chapter MUST start at ${range.start} seconds
- The final chapter MUST end at ${range.end} seconds
- There must be NO gaps between chapters - each chapter's startTime must equal the previous chapter's endTime
- ALL transcript content in this part must be covered - do not skip or omit any portions
- Do NOT create chapters outside ${range.start}s-${range.end}s, and do not add placeholder chapters for parts of the video that are not in this transcript`
    : `- Chapters MUST cover the ENTIRE video from start (0s) to end (${videoDuration}s)
- The first chapter MUST start at 0 seconds
- The final chapter MUST end at ${videoDuration} seconds
- There must be NO gaps between chapters - each chapter's startTime must equal the previous chapter's endTime
- ALL transcript content must be covered - do not skip or omit any portions`;
  const exampleStart = multiPart ? range.start : 0;
  const exampleEnd = multiPart ? range.end : videoDuration;
  const exampleLastSummary = multiPart ? 'Final chapter - must end at the end of this part' : 'Final chapter - must end at video duration';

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
${coverageRequirements}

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
          "startTime": ${exampleStart},
          "endTime": ${exampleStart + 180},
          "summary": "Detailed chapter summary"
        },
        {
          "title": "Last chapter title",
          "startTime": ...,
          "endTime": ${exampleEnd},
          "summary": "${exampleLastSummary}"
        }
      ]
    }
  ]
}`;

  const llmBreakdown = await generateStructured('videoBreakdown', breakdownSchemaFor(range), prompt, { name: 'video_breakdown' });

  // The schema guarantees at least one chapter inside the range, so the repair always keeps one.
  const repair = repairChapterBoundaries(llmBreakdown.topics, range);
  if (repair.dropped || repair.moved) {
    logger.warn(`Repaired chapter boundaries for ${range.start}-${range.end}s: dropped ${repair.dropped} chapter(s), moved ${repair.moved} boundary time(s)`);
  }

  // Add transcripts to chapters
  const topicsWithTranscripts: TopicWithChapters[] = repair.topics.map((topic) => ({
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
