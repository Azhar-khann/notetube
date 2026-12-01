import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { categories, collections, goals, messages, notifications, quiz, roadmapResources, roadmaps, userRecommendations, users, videos } from '../db/schema';
import { DEMO_CATEGORIES, DEMO_GOALS, DEMO_NOTES, DEMO_PROGRESS, DEMO_ROADMAP_ADDITIONS, DEMO_TIMESTAMP_NOTES, DEMO_USER_ID } from '../demo/content';
import {
  buildDemoRecommendations, buildDemoRoadmap, buildDemoVideoRows, buildNote, checkDemoReadings, checkDemoRoadmap, checkDemoTimestampNotes, checkDemoVideo,
  currentClockFormat, takeQuiz,
} from '../demo/build';
import { SeedRefused, inspectDatabase, seedDemoDatabase } from '../demo/database';
import { allSources, clearDatabase, fakeRecommendations, fakeRoadmap, fakeSource, generated } from './helpers/demoFixtures';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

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

  it('has readings for every topic, numbered 1..N across topics as the app does', () => {
    const rows = buildDemoVideoRows(fakeSource('5C_HPTJg5ek'));

    expect(rows.readings.topics.map((t) => [t.topic, t.description, t.readings.map((r) => [r.id, r.url])])).toEqual([
      ['Topic 0', 'Further reading', [[1, 'https://example.com/fine'], [2, 'https://example.com/bot-check']]],
      ['Topic 1', 'More reading', [[3, 'https://example.com/more']]],
    ]);
  });

  it('drops readings with a confirmed broken link and keeps ones a bot check refused', () => {
    const rows = buildDemoVideoRows(fakeSource('5C_HPTJg5ek'));

    expect(rows.droppedReadings).toEqual([
      { url: 'https://example.com/gone', reason: 'HTTP 404' },
      { url: 'https://example.com/moved-away', reason: 'HTTP 404' },
    ]);

    const dns = buildDemoVideoRows(fakeSource('5C_HPTJg5ek', [{ status: 200, ok: true }, { error: 'getaddrinfo ENOTFOUND example.com' }, { error: 'fetch failed' }]));
    expect(dns.droppedReadings.map((d) => d.url)).toEqual(['https://example.com/gone', 'https://example.com/moved-away']);
  });

  it('leaves out a topic whose every reading has a broken link', () => {
    const source = fakeSource('5C_HPTJg5ek');
    source.moreReadings.readingUrls[0] = { ...source.moreReadings.readingUrls[0], ok: false, status: 410 };

    expect(buildDemoVideoRows(source).readings.topics.map((t) => t.topic)).toEqual(['Topic 0']);
  });

  it('reports topics without readings and readings without a link check', () => {
    const source = fakeSource('5C_HPTJg5ek');
    expect(checkDemoReadings(source.result, source.moreReadings)).toEqual([]);
    expect(checkDemoReadings(source.result, undefined)).toEqual(['no readings for topics 2-2 (run pnpm --filter @notetube/api demo:readings --run)']);

    source.moreReadings.readingUrls.pop();
    expect(checkDemoReadings(source.result, source.moreReadings)).toEqual(['reading https://example.com/moved-away has no link check']);

    source.moreReadings.topics[0].step = { ...source.moreReadings.topics[0].step, ok: false, value: undefined, error: 'timeout' };
    expect(checkDemoReadings(source.result, source.moreReadings)).toEqual(["topic 1's readings failed: timeout"]);
    expect(checkDemoReadings(source.result, { ...source.moreReadings, topics: [] })).toEqual([
      'topic 1 has no readings (run pnpm --filter @notetube/api demo:readings --run)',
    ]);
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

  it('places timestamp notes only within the part of a video the demo user has watched', () => {
    const sources = allSources();
    for (const source of sources.values()) source.duration = 10_000;
    expect(checkDemoTimestampNotes(sources)).toEqual([]);

    // 30% of a 10-minute video is 3:00; a note at 8:00 can't have been written yet.
    sources.get('kCc8FmEb1nY')!.duration = 600;
    expect(checkDemoTimestampNotes(sources)).toEqual(['kCc8FmEb1nY: a timestamp note at 8:00 is past the 3:00 watched', 'kCc8FmEb1nY: a timestamp note at 14:40 is past the 3:00 watched', 'kCc8FmEb1nY: a timestamp note at 22:20 is past the 3:00 watched']);
  });

  it('writes timestamp notes on ten videos, 2 to 4 each, and none twice', () => {
    const videos = [...DEMO_NOTES, ...DEMO_TIMESTAMP_NOTES].map((n) => n.videoId);
    expect(new Set(videos).size).toBe(videos.length);
    expect(videos).toHaveLength(10);
    expect(DEMO_TIMESTAMP_NOTES.every((n) => n.timestamps.length >= 2 && n.timestamps.length <= 4)).toBe(true);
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
      categories: 5, collections: 10, videos: 15, quizQuestions: 60, readingsKept: 45, messages: 90,
      goals: { total: 5, achieved: 1 },
      roadmap: { topics: 3, resources: 5, resourcesDone: 4, topicsDone: 2 },
      recommendations: { kept: 1 },
      progress: { completed: 7, partlyWatched: 8 },
      notes: 3, timestampNotes: 33,
    });
    expect(summary.readingsDropped).toHaveLength(30);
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

    // Completions go up and down over the last week, and today (a UTC day, like CURRENT_DATE) always has some.
    const done = await db.select({ completedAt: videos.completedAt }).from(videos).where(eq(videos.completed, true));
    const perDay = new Map<string, number>();
    for (const { completedAt } of done) {
      const day = completedAt!.toISOString().slice(0, 10);
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    expect(perDay.get(new Date().toISOString().slice(0, 10))).toBeGreaterThan(0);
    expect(new Set(perDay.values()).size).toBeGreaterThan(1);

    expect(await db.select().from(userRecommendations)).toHaveLength(1);
    expect(await inspectDatabase()).toEqual({ kind: 'demo' });
  });

  it("puts each day's activity on its own UTC day, even when seeded just after midnight UTC", async () => {
    const now = new Date();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 20));
    try {
      await seedDemoDatabase(allSources(), generated(), { reset: false });
    } finally {
      vi.useRealTimers();
    }

    // The dashboard counts days by the database's CURRENT_DATE, which is UTC.
    const rows = await db
      .select({
        youtubeId: videos.youtubeVideoId,
        completedDaysAgo: sql<number | null>`CURRENT_DATE - DATE(${videos.completedAt})`,
        watchedDaysAgo: sql<number>`CURRENT_DATE - DATE(${videos.updatedAt})`,
      })
      .from(videos);
    const daysAgo = new Map(rows.map((r) => [r.youtubeId, r]));
    for (const c of DEMO_PROGRESS.completed) expect([c.videoId, daysAgo.get(c.videoId)!.completedDaysAgo]).toEqual([c.videoId, c.daysAgo]);
    for (const p of DEMO_PROGRESS.partlyWatched) expect([p.videoId, daysAgo.get(p.videoId)!.watchedDaysAgo]).toEqual([p.videoId, p.daysAgo]);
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
