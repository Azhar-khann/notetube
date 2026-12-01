import { beforeEach, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import {
  breakdowns, categories, collections, goalVideos, goals, messages, notes, notifications, quiz, readings, roadmapResources,
  roadmapTopics, roadmaps, timestampNotes, userRecommendations, users, videos,
} from '../db/schema';
import type { PipelineResult } from '../evals/pipeline';
import type { StepRecord } from '../evals/context';
import type { UrlCheck } from '../evals/checks';
import { DEMO_CATEGORIES, DEMO_GOALS, DEMO_MODEL, DEMO_ROADMAP_ADDITIONS, DEMO_ROADMAP_GOAL, DEMO_USER_ID, DEMO_VIDEO_IDS } from '../demo/content';
import {
  buildDemoRecommendations, buildDemoRoadmap, buildDemoVideoRows, buildNote, checkDemoRoadmap, checkDemoVideo, currentClockFormat, takeQuiz,
  type DemoVideoSource,
} from '../demo/build';
import type { CachedRecommendations, CachedRoadmap } from '../demo/generated';
import { SeedRefused, inspectDatabase, seedDemoDatabase } from '../demo/database';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

const TRANSCRIPT = "[0:00] the creator's own words";

function step<T>(value: T, item?: string): StepRecord<T> {
  return {
    step: 'test', item, ok: true, value, calls: 1, retries: 0, failedAttempts: 0, latencyMs: 1,
    costUsd: 0, newCostUsd: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, webSearchCalls: 0, logged: [],
  };
}

/** A small cached output in the eval harness's format: 2 topics, 3 readings, 3 chat turns. */
function fakeSource(youtubeId: string, urlChecks?: Partial<UrlCheck>[]): DemoVideoSource {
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
  return { youtubeId, title: `Title of ${youtubeId}`, duration: 120, result };
}

const allSources = () => new Map(DEMO_VIDEO_IDS.map((id) => [id, fakeSource(id)]));

/** A roadmap in demo/generate.ts's format: 3 topics; the first one's only link doesn't resolve, like the real one. */
function fakeRoadmap(): CachedRoadmap {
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
function fakeRecommendations(): CachedRecommendations {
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

const generated = () => ({ roadmap: fakeRoadmap(), recommendations: fakeRecommendations() });

async function clearDatabase() {
  for (const table of [
    userRecommendations, notifications, roadmapResources, roadmapTopics, roadmaps, goalVideos, goals, timestampNotes, notes,
    messages, quiz, readings, breakdowns, videos, collections, categories, users,
  ]) {
    await db.delete(table);
  }
}

beforeEach(clearDatabase);

describe('demo rows', () => {
  it('leaves out the chapter transcripts', () => {
    const rows = buildDemoVideoRows(fakeSource('5C_HPTJg5ek'));

    expect(JSON.stringify(rows)).not.toContain("creator's own words");
    const chapters = rows.video.breakdown.topics.flatMap((t) => t.chapters);
    expect(chapters.map((c) => c.transcript)).toEqual(['', '']);
  });

  it('numbers quiz questions 1..N across topics, as the app does', () => {
    const rows = buildDemoVideoRows(fakeSource('5C_HPTJg5ek'));

    expect(rows.quiz.topics.flatMap((t) => t.questions.map((q) => q.id))).toEqual([1, 2, 3, 4]);
  });

  it('drops readings with a confirmed broken link and keeps ones a bot check refused', () => {
    const rows = buildDemoVideoRows(fakeSource('5C_HPTJg5ek'));

    expect(rows.readings.topics[0].readings.map((r) => [r.id, r.url])).toEqual([
      [1, 'https://example.com/fine'],
      [2, 'https://example.com/bot-check'],
    ]);
    expect(rows.droppedReadings).toEqual([{ url: 'https://example.com/gone', reason: 'HTTP 404' }]);

    const dns = buildDemoVideoRows(fakeSource('5C_HPTJg5ek', [{ status: 200, ok: true }, { error: 'getaddrinfo ENOTFOUND example.com' }, { error: 'fetch failed' }]));
    expect(dns.droppedReadings.map((d) => d.url)).toEqual(['https://example.com/gone']);
  });

  it("re-formats cached subtopic timestamps in the app's h:mm:ss format", () => {
    const rows = buildDemoVideoRows(fakeSource('HXV3zeQKqGY'));

    expect(rows.breakdown.mainTopics.map((t) => t.subtopics[0].timestamp)).toEqual(['0:45', '4:06:51']);
    expect(currentClockFormat('1:02:03')).toBe('1:02:03');
    expect(currentClockFormat('not a time')).toBe('not a time');
  });

  it('reports every missing or failed step', () => {
    const source = fakeSource('5C_HPTJg5ek');
    source.result.steps.quiz![1] = { ...source.result.steps.quiz![1], ok: false, value: undefined, error: 'timeout' };
    delete source.result.steps.mindMap;

    expect(checkDemoVideo('5C_HPTJg5ek', source.result, { title: 'Rust', duration: 150 })).toEqual([
      'step mindMap is missing',
      'step quiz[1] failed: timeout',
    ]);
    expect(checkDemoVideo('5C_HPTJg5ek', undefined, undefined)).toEqual(['no cached output at outputs/5C_HPTJg5ek/gpt-6.1-terra.json']);
  });
});

describe('demo roadmap, recommendations and notes', () => {
  it("drops links that don't resolve on YouTube and adds the demo user's own resources", () => {
    const { content, dropped } = buildDemoRoadmap(fakeRoadmap());

    expect(content.topics.map((t) => t.resources.map((r) => r.name))).toEqual([
      DEMO_ROADMAP_ADDITIONS.resources.map((r) => r.name),
      ['Video 1'],
      ['Video 3', 'Video 4'],
    ]);
    expect(dropped).toEqual([{ link: 'https://www.youtube.com/watch?v=video2', reason: "doesn't resolve on YouTube (oEmbed HTTP 404)" }]);
    expect(buildDemoRecommendations(fakeRecommendations()).recommendations.map((r) => r.id)).toEqual(['r1']);
  });

  it('takes a quiz with the given share right, the wrong answers spread through it', () => {
    const choices = [0, 1, 2, 3].map((choiceIndex) => ({ choiceIndex, choice: `Choice ${choiceIndex}` }));
    const topic = (name: string, ids: number[]) => ({ name, questions: ids.map((id) => ({ id, question: 'Q', choices, correctAnswer: 3, userAnswer: null })) });

    const { topics, correct } = takeQuiz([topic('A', [1, 2, 3, 4, 5]), topic('B', [6, 7, 8, 9, 10])], 0.8);

    expect(correct).toBe(8);
    const answers = topics.flatMap((t) => t.questions.map((q) => q.userAnswer));
    expect(answers.filter((a) => a === 3)).toHaveLength(8);
    expect(answers).toEqual([3, 3, 0, 3, 3, 3, 3, 0, 3, 3]); // wrong answers at the 3rd and 8th questions, not bunched up
  });

  it('writes notes the way the notes editor saves them', () => {
    const note = buildNote([['h2', 'Idea'], ['p', 'Steps & slopes'], ['ol', ['One', 'Two']]]);

    expect(note.content).toEqual({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Idea' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Steps & slopes' }] },
        {
          type: 'orderedList', attrs: { start: 1 },
          content: ['One', 'Two'].map((t) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] })),
        },
      ],
    });
    expect(note.contentHtml).toBe('<h2>Idea</h2><p>Steps &amp; slopes</p><ol><li><p>One</p></li><li><p>Two</p></li></ol>');
  });

  it('refuses a roadmap whose links were never checked', () => {
    const cached = fakeRoadmap();
    cached.linkChecks = cached.linkChecks.slice(1);

    expect(checkDemoRoadmap(cached)).toEqual(['roadmap link https://www.youtube.com/watch?v=video1 has no completed oEmbed check']);
    expect(checkDemoRoadmap(undefined)[0]).toContain('no cached roadmap');
  });
});

describe('seeding the demo database', () => {
  it('fills an empty database with the videos, goals, roadmap, notes, notifications and a week of progress', async () => {
    expect(await inspectDatabase()).toEqual({ kind: 'empty' });

    const summary = await seedDemoDatabase(allSources(), generated(), { reset: false });

    expect(summary).toMatchObject({
      categories: 5, collections: 10, videos: 15, quizQuestions: 60, readingsKept: 30, messages: 90,
      goals: { total: 5, achieved: 1 },
      roadmap: { topics: 3, resources: 5, resourcesDone: 4, topicsDone: 2 },
      recommendations: { kept: 1 },
      progress: { completed: 7, partlyWatched: 8 },
      notes: 3, timestampNotes: 9,
    });
    expect(summary.readingsDropped).toHaveLength(15);
    expect(summary.roadmap.linksDropped).toHaveLength(1);
    expect((await db.select().from(categories)).map((c) => c.name).sort()).toEqual(DEMO_CATEGORIES.map((c) => c.name).sort());
    expect(await db.select({ id: users.id }).from(users)).toEqual([{ id: DEMO_USER_ID }]);

    // Goal dates are relative to today: the programming goal is due in exactly 3 days.
    const [due] = await db.select().from(goals).where(eq(goals.title, DEMO_GOALS[2].title));
    expect(Math.round((new Date(due.targetDate).getTime() - new Date(new Date().toISOString().slice(0, 10)).getTime()) / 86_400_000)).toBe(3);

    // The app's own checks made the notifications: that goal's reminder, and the achieved goal.
    const made = await db.select({ type: notifications.type, isRead: notifications.isRead }).from(notifications);
    expect(made.sort((a, b) => String(a.type).localeCompare(String(b.type)))).toEqual([
      { type: 'goal_completed', isRead: false },
      { type: 'goal_deadline', isRead: false },
    ]);

    // Taken quizzes are saved as submitted, with every question answered.
    // Of 4 questions each in the fixture: 100% -> 4, 83%, 77% and 63% -> 3.
    expect(Object.fromEntries(summary.quizzesTaken.map((q) => [q.youtubeId, q.correct]))).toEqual({
      '5C_HPTJg5ek': 4, fNk_zzaMoSs: 3, sDv4f4s2SB8: 3, Th8JoIan4dg: 3,
    });
    const taken = await db.select().from(quiz).where(eq(quiz.isSubmitted, true));
    expect(taken).toHaveLength(4);
    expect(taken.every((q) => (q.topics as { questions: { userAnswer: number | null }[] }[]).every((t) => t.questions.every((x) => x.userAnswer !== null)))).toBe(true);

    // Completions go up and down over the last week, and today always has some.
    const done = await db.select({ completedAt: videos.completedAt }).from(videos).where(eq(videos.completed, true));
    const perDay = new Map<string, number>();
    for (const { completedAt } of done) {
      const day = completedAt!.toDateString();
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    expect(perDay.get(new Date().toDateString())).toBeGreaterThan(0);
    expect(new Set(perDay.values()).size).toBeGreaterThan(1);

    expect(await db.select().from(userRecommendations)).toHaveLength(1);
    expect(await inspectDatabase()).toEqual({ kind: 'demo' });
  });

  it('refuses to run twice unless --reset, which replaces the demo data', async () => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });

    await expect(seedDemoDatabase(allSources(), generated(), { reset: false })).rejects.toThrow(SeedRefused);
    await expect(seedDemoDatabase(allSources(), generated(), { reset: false })).rejects.toThrow('--reset');

    await seedDemoDatabase(allSources(), generated(), { reset: true });
    expect(await db.select().from(videos)).toHaveLength(15);
    expect(await db.select().from(messages)).toHaveLength(90);
    expect(await db.select().from(users)).toHaveLength(1);
    expect(await db.select().from(goals)).toHaveLength(5);
    expect(await db.select().from(roadmaps)).toHaveLength(1);
    expect(await db.select().from(roadmapResources)).toHaveLength(5);
    expect(await db.select().from(notifications)).toHaveLength(2);
  });

  it("refuses a database that holds anyone else's data, even with --reset, and deletes nothing", async () => {
    await db.insert(users).values({ firstName: 'Local', lastName: 'user' });

    expect(await inspectDatabase()).toMatchObject({ kind: 'other' });
    await expect(seedDemoDatabase(allSources(), generated(), { reset: true })).rejects.toThrow("isn't empty");
    expect(await db.select({ firstName: users.firstName }).from(users)).toEqual([{ firstName: 'Local' }]);
  });

  it('refuses a demo database that someone has since added a video to', async () => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });
    const [collection] = await db.select().from(collections).limit(1);
    await db.insert(videos).values({
      userId: DEMO_USER_ID, collectionId: collection.id, youtubeVideoId: 'dQw4w9WgXcQ', title: 'Mine', duration: 212, watchProgress: 0,
    });

    await expect(seedDemoDatabase(allSources(), generated(), { reset: true })).rejects.toThrow("aren't part of the demo");
    expect(await db.select().from(videos)).toHaveLength(16);
  });

  it('refuses a demo database that someone has since added a goal to', async () => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });
    await db.insert(goals).values({ userId: DEMO_USER_ID, title: 'Learn Spanish', color: '#3B82F6', targetDate: '2027-06-01' });

    await expect(seedDemoDatabase(allSources(), generated(), { reset: true })).rejects.toThrow("aren't part of the demo");
    expect(await db.select().from(goals)).toHaveLength(6);
  });
});
