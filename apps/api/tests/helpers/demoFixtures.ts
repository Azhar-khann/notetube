/**
 * Demo seed fixtures: small cached outputs in the eval harness's and demo/generate.ts's
 * formats, so the seed runs offline. Import after mocking ../db with a test database.
 */
import { randomUUID } from 'node:crypto';
import { db } from '../../db';
import {
  breakdowns, categories, collections, goalVideos, goals, messages, notes, notifications, quiz, readings, roadmapResources,
  roadmapTopics, roadmaps, timestampNotes, userRecommendations, users, videos,
} from '../../db/schema';
import type { PipelineResult } from '../../evals/pipeline';
import type { StepRecord } from '../../evals/context';
import type { UrlCheck } from '../../evals/checks';
import { DEMO_MODEL, DEMO_ROADMAP_GOAL, DEMO_VIDEO_IDS } from '../../demo/content';
import type { DemoVideoSource } from '../../demo/build';
import type { CachedRecommendations, CachedRoadmap, CachedTopicReadings } from '../../demo/generated';

export const TRANSCRIPT = "[0:00] the creator's own words";

function step<T>(value: T, item?: string): StepRecord<T> {
  return {
    step: 'test', item, ok: true, value, calls: 1, retries: 0, failedAttempts: 0, latencyMs: 1,
    costUsd: 0, newCostUsd: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, webSearchCalls: 0, logged: [],
  };
}

/**
 * A small cached output in the eval harness's format: 2 topics, 3 chat turns, and readings for
 * both topics: 3 for the first (from the eval) and 2 for the second (from demo/readings.ts).
 */
export function fakeSource(youtubeId: string, urlChecks?: Partial<UrlCheck>[]): DemoVideoSource {
  const topics = [0, 1].map((t) => ({
    id: randomUUID(),
    topic: `Topic ${t}`,
    description: 'About it',
    chapters: [{ id: randomUUID(), title: `Chapter ${t}`, startTime: t * 60, endTime: t * 60 + 60, summary: 'Summary', transcript: TRANSCRIPT }],
  }));
  const choices = [0, 1, 2, 3].map((choiceIndex) => ({ choiceIndex, choice: `Choice ${choiceIndex}` }));
  const urls = ['https://example.com/fine', 'https://example.com/gone', 'https://example.com/bot-check'];
  const checks = urlChecks ?? [{ status: 200, ok: true }, { status: 404, ok: false }, { status: 403, ok: false, blocked: true }];
  const result: PipelineResult = {
    videoId: youtubeId, model: 'gpt-6.1-terra', effort: 'low', fingerprint: 'x', generatedAt: '2026-11-30T00:00:00Z', durationSec: 1,
    steps: {
      breakdown: step({ overallSummary: 'Overall', topics }),
      simplifiedChapters: step(topics.map((t) => ({ title: t.topic, description: t.description, chapters: [] }))),
      description: step('A short description.'),
      titleOverview: step({ title: 'Video title', overview: 'Overview' }),
      keyTakeaways: step([{ title: 'Takeaway', description: ['One'] }]),
      mindMap: step({ mainNode: { name: 'Root', description: 'Root node' } }),
      topicEnhancement: topics.map((t, i) =>
        step({
          name: t.topic, description: 'd', duration: 60,
          // The cached outputs predate h:mm:ss, so a 4-hour video's subtopic reads "246:51".
          subtopics: [{ id: t.chapters[0].id, title: 'Sub', description: 'd', timestamp: i === 0 ? '0:45' : '246:51', duration: '3min', keyPoints: [], tags: [], details: '' }],
        }, String(i))
      ),
      // The eval leaves every question id at 0; the app renumbers them.
      quiz: topics.map((t, i) =>
        step({ name: t.topic, questions: [0, 1].map(() => ({ id: 0, question: 'Q?', choices, correctAnswer: 1, userAnswer: null })) }, String(i))
      ),
      readings: step({
        description: 'Further reading',
        readings: urls.map((url) => ({ title: url, url, source: 'Example', excerpt: 'Excerpt' })),
      }),
      chat: [1, 2, 3].map((n) => ({ question: `Question ${n}?`, routing: step([0]), answer: step(`Answer ${n}.`) })),
    },
    checks: { readingUrls: urls.map((url, i) => ({ url, checkedAt: '2026-11-30T00:00:00Z', ok: false, ...checks[i] })) },
  };
  const moreUrls = ['https://example.com/more', 'https://example.com/moved-away'];
  const moreReadings: CachedTopicReadings = {
    youtubeId, model: 'gpt-6.1-terra', effort: 'low',
    topics: [{
      index: 1,
      topic: 'Topic 1',
      step: step({ description: 'More reading', readings: moreUrls.map((url) => ({ title: url, url, source: 'Example', excerpt: 'Excerpt' })) }, '1'),
    }],
    readingUrls: [
      { url: moreUrls[0], checkedAt: '2026-12-01T00:00:00Z', ok: true, status: 200 },
      { url: moreUrls[1], checkedAt: '2026-12-01T00:00:00Z', ok: false, status: 404 },
    ],
  };
  return { youtubeId, title: `Title of ${youtubeId}`, duration: 120, result, moreReadings };
}

export const allSources = () => new Map(DEMO_VIDEO_IDS.map((id) => [id, fakeSource(id)]));

/** A roadmap in demo/generate.ts's format: 3 topics; the first one's only link doesn't resolve, like the real one. */
export function fakeRoadmap(): CachedRoadmap {
  const resource = (n: number) => ({
    name: `Video ${n}`, overview: 'Overview', link: `https://www.youtube.com/watch?v=video${n}`, rating: 4.5,
    totalduration: '≈ 20 min', channel: 'Channel', type: 'video' as const,
  });
  const checkedAt = '2026-11-30T00:00:00Z';
  return {
    goal: DEMO_ROADMAP_GOAL, model: DEMO_MODEL, effort: 'low', generatedAt: checkedAt,
    usage: { calls: 1, inputTokens: 900, outputTokens: 2500 }, costUsd: 0.014,
    roadmap: {
      title: 'LLMs from the math up', overview: 'Overview', prerequisites: ['Algebra'], learningOutcomes: ['Understand LLMs'], skills: ['Attention'],
      topics: [
        { name: 'Linear algebra', overview: 'Vectors', duration: '1 week', resources: [resource(2)] },
        { name: 'Calculus', overview: 'Derivatives', duration: '1 week', resources: [resource(1)] },
        { name: 'Transformers', overview: 'Attention', duration: '2 weeks', resources: [resource(3), resource(4)] },
      ],
    },
    linkChecks: [
      { link: resource(1).link, ok: true, status: 200, checkedAt },
      { link: resource(2).link, ok: false, status: 404, checkedAt },
      { link: resource(3).link, ok: true, status: 200, checkedAt },
      { link: resource(4).link, ok: true, status: 200, checkedAt },
    ],
  };
}

/** Recommendations in demo/generate.ts's format; the second link doesn't resolve. */
export function fakeRecommendations(): CachedRecommendations {
  const rec = (n: number) => ({
    id: `r${n}`, type: 'video' as const, title: `Recommendation ${n}`, description: 'd',
    link: `https://www.youtube.com/watch?v=rec${n}`, totalDuration: 15, matchPercentage: 90, added: false,
  });
  const checkedAt = '2026-11-30T00:00:00Z';
  return {
    model: DEMO_MODEL, effort: 'low', generatedAt: checkedAt, usage: { calls: 1, inputTokens: 20000, outputTokens: 500 }, costUsd: 0.024,
    recommendations: [rec(1), rec(2)],
    linkChecks: [{ link: rec(1).link, ok: true, status: 200, checkedAt }, { link: rec(2).link, ok: false, status: 404, checkedAt }],
  };
}

export const generated = () => ({ roadmap: fakeRoadmap(), recommendations: fakeRecommendations() });

export async function clearDatabase() {
  for (const table of [
    userRecommendations, notifications, roadmapResources, roadmapTopics, roadmaps, goalVideos, goals, timestampNotes, notes,
    messages, quiz, readings, breakdowns, videos, collections, categories, users,
  ]) {
    await db.delete(table);
  }
}
