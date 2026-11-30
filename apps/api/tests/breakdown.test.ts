import { afterEach, describe, expect, it } from 'vitest';
import { LLMOutputError } from '../lib/llm';
import { toStrictJsonSchema } from '../lib/strictJsonSchema';
import { generateVideoBreakdown, LLMVideoBreakdownSchema, repairChapterBoundaries } from '../routes/videos/services/generateVideoBreakdown';
import type { Transcript } from '../routes/videos/types';
import { fakeOpenAI, resetFakeOpenAI } from './helpers/fakeOpenAI';

afterEach(resetFakeOpenAI);

const ch = (startTime: number, endTime: number, title = `${startTime}-${endTime}`) => ({ title, startTime, endTime, summary: 's' });
const times = (topics: { chapters: { startTime: number; endTime: number }[] }[]) =>
  topics.flatMap((t) => t.chapters.map((c) => [c.startTime, c.endTime]));

describe('repairChapterBoundaries', () => {
  it('leaves chapters that already cover the range untouched', () => {
    const topics = [{ topic: 'A', chapters: [ch(0, 100), ch(100, 250)] }, { topic: 'B', chapters: [ch(250, 600)] }];
    const r = repairChapterBoundaries(topics, { start: 0, end: 600 });
    expect(r).toMatchObject({ dropped: 0, moved: 0 });
    expect(r.topics).toEqual(topics);
  });

  it('closes gaps and overlaps so each chapter starts where the previous one ends', () => {
    const r = repairChapterBoundaries([{ topic: 'A', chapters: [ch(3, 100), ch(110, 260), ch(250, 590)] }], { start: 0, end: 600 });
    expect(times(r.topics)).toEqual([[0, 100], [100, 260], [260, 600]]);
    expect(r).toMatchObject({ dropped: 0, moved: 4 });
  });

  it('drops chapters outside the range or inside an earlier chapter, clips the rest and drops empty topics', () => {
    const input = [
      { topic: 'Before', chapters: [ch(0, 3600)] },
      { topic: 'Real', chapters: [ch(7100, 7600), ch(7600, 9000), ch(8000, 8500)] },
      { topic: 'Past the end', chapters: [ch(12_000, 13_000)] },
    ];
    const r = repairChapterBoundaries(input, { start: 7200, end: 10_800 });
    expect(r.topics.map((t) => t.topic)).toEqual(['Real']);
    expect(times(r.topics)).toEqual([[7200, 7600], [7600, 10_800]]);
    expect(r.dropped).toBe(3);
    expect(input[1].chapters[0].startTime).toBe(7100); // the input is not changed
  });

  it('sorts chapters within a topic by time', () => {
    const r = repairChapterBoundaries([{ topic: 'A', chapters: [ch(300, 600, 'second'), ch(0, 300, 'first')] }], { start: 0, end: 600 });
    expect(r.topics[0].chapters.map((c) => c.title)).toEqual(['first', 'second']);
  });
});

describe('generateVideoBreakdown', () => {
  /** One caption segment per minute. */
  const transcript = (minutes: number): Transcript[] =>
    Array.from({ length: minutes }, (_, i) => ({ text: `minute ${i}`, startMs: i * 60_000, endMs: (i + 1) * 60_000 }));
  const reply = (summary: string, chapters: ReturnType<typeof ch>[]) =>
    JSON.stringify({ overallSummary: summary, topics: [{ topic: summary, description: 'd', chapters }] });

  it('asks a single-chunk video to cover the whole video', async () => {
    const requests = fakeOpenAI([reply('Short', [ch(0, 300), ch(300, 600)])]);
    const bd = await generateVideoBreakdown(transcript(10), 'Short video', 600);

    const prompt = requests[0].body.messages[0].content as string;
    expect(prompt).toContain('Chapters MUST cover the ENTIRE video from start (0s) to end (600s)');
    expect(prompt).toContain('The final chapter MUST end at 600 seconds');
    expect(times(bd.topics)).toEqual([[0, 300], [300, 600]]);
    // The range check is a Zod refinement only: OpenAI gets the registered schema (see strictSchemas.test.ts).
    expect(requests[0].body.response_format.json_schema.schema).toEqual(toStrictJsonSchema(LLMVideoBreakdownSchema));
  });

  it('asks each part of a long video to cover only its own range, and repairs chapters outside it', async () => {
    // A 3-hour video is split into 0-7200 s and 7200-10800 s. Each reply makes the old mistake:
    // part 1 adds a placeholder for the rest of the video, part 2 repeats chapters for the first part.
    const requests = fakeOpenAI([
      reply('Part one', [ch(0, 3600), ch(3600, 7200), ch(7200, 10_800, 'Remaining video not provided')]),
      reply('Both parts', [ch(0, 7200, 'Earlier content'), ch(7200, 9000), ch(9000, 10_800)]),
    ]);
    const bd = await generateVideoBreakdown(transcript(180), 'Long video', 10_800);

    const [first, second] = requests.map((r) => r.body.messages[0].content as string);
    expect(first).not.toContain('cover the ENTIRE video');
    expect(first).toContain('This part covers 0s to 7200s of the video');
    expect(first).toContain('The final chapter MUST end at 7200 seconds');
    expect(first).toContain('do not say that the video or its transcript ends at 7200s');
    expect(second).toContain('This part covers 7200s to 10800s of the video');
    expect(second).toContain('The first chapter MUST start at 7200 seconds');
    expect(second).not.toContain('do not say that the video or its transcript ends');

    const chapters = bd.topics.flatMap((t) => t.chapters);
    expect(times(bd.topics)).toEqual([[0, 3600], [3600, 7200], [7200, 9000], [9000, 10_800]]);
    expect(chapters.map((c) => c.title)).not.toContain('Remaining video not provided');
    expect(chapters.every((c) => c.transcript.length > 0)).toBe(true);
    expect(bd.overallSummary).toBe('Both parts');
  });

  it('retries once, naming the range, when no chapter falls inside it', async () => {
    const requests = fakeOpenAI([reply('Wrong units', [ch(60_000, 600_000)]), reply('Fixed', [ch(0, 600)])]);
    const bd = await generateVideoBreakdown(transcript(10), 'Short video', 600);

    expect(requests).toHaveLength(2);
    const retry = requests[1].body.messages.at(-1).content as string;
    expect(retry).toMatch(/failed validation/);
    expect(retry).toContain('The chapters must cover exactly 0s to 600s');
    expect(times(bd.topics)).toEqual([[0, 600]]);
  });

  it('fails when the retry also has no chapter inside the range', async () => {
    const requests = fakeOpenAI([reply('Wrong units', [ch(60_000, 600_000)])]);
    await expect(generateVideoBreakdown(transcript(10), 'Short video', 600)).rejects.toBeInstanceOf(LLMOutputError);
    expect(requests).toHaveLength(2);
  });
});
