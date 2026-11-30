import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generateStructured, setLLMFetch } from '../lib/llm';
import { installCachingFetch, isRetryRequest, parseUsage, requestKey, type Spend } from '../evals/cache';
import { chapterCoverage, goldTopics, quizIssues, scoreRouting } from '../evals/checks';
import { runStep } from '../evals/context';
import { quizJudgePrompt } from '../evals/judge/prompts';
import { sampleChapters, type Judgment } from '../evals/judge/run';
import { costOf, costOfEstimate, pipelineCalls } from '../evals/pricing';
import { agreementFrom, lowestJudgments, pairWithCurrentScores, parseCsv, sampleJudgments } from '../evals/review';
import { englishScore } from '../evals/transcripts';
import { transcriptRange } from '../evals/util';
import type { VideoBreakdown } from '../routes/videos/types';

const usage = (u: Partial<Parameters<typeof costOf>[1]> = {}) => ({
  inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, reasoningTokens: 0, webSearchCalls: 0, ...u,
});

describe('chapter coverage', () => {
  const spans = (...pairs: [number, number][]) => pairs.map(([start, end]) => ({ start, end }));

  it('passes chapters that tile the video', () => {
    const c = chapterCoverage(spans([0, 60], [60, 150], [150, 300]), 300);
    expect(c).toMatchObject({ ok: true, count: 3, startsAtZero: true, endOk: true, meanLengthSec: 100 });
    expect(c.gaps.count + c.overlaps.count).toBe(0);
  });

  it('measures gaps and overlaps, treating 1 s as touching', () => {
    const c = chapterCoverage(spans([0, 60], [61, 100], [130, 200], [190, 300]), 300);
    expect(c.ok).toBe(false);
    expect(c.gaps).toEqual({ count: 1, totalSec: 30, maxSec: 30 });
    expect(c.overlaps).toEqual({ count: 1, totalSec: 10, maxSec: 10 });
  });

  it('counts a chapter inside another as an overlap of its own length', () => {
    const c = chapterCoverage(spans([0, 300], [100, 120]), 300);
    expect(c.overlaps).toEqual({ count: 1, totalSec: 20, maxSec: 20 });
  });

  it('flags a late start and an early end beyond the tolerance', () => {
    const c = chapterCoverage(spans([12, 100], [100, 3500]), 3600);
    expect(c.startsAtZero).toBe(false);
    expect(c.endOk).toBe(false); // tolerance is max(5 s, 1% of 3600 s = 36 s)
    expect(chapterCoverage(spans([0, 3570]), 3600).endOk).toBe(true);
  });
});

describe('quiz structure', () => {
  const q = (choices: string[], correctAnswer: number) => ({ question: 'What?', choices: choices.map((choice) => ({ choice })), correctAnswer });
  it('accepts 4 distinct choices with a valid index', () => expect(quizIssues(q(['a', 'b', 'c', 'd'], 3))).toEqual([]));
  it('flags duplicates, wrong counts and bad indices', () => {
    expect(quizIssues(q(['a', 'A ', 'c', 'd'], 0))).toEqual(['duplicate choices']);
    expect(quizIssues(q(['a', 'b', 'c'], 1))).toEqual(['3 choices']);
    expect(quizIssues(q(['a', 'b', 'c', 'd'], 1.5))).toEqual(['answer index 1.5']);
  });
});

describe('topic routing', () => {
  const bd = {
    overallSummary: '',
    topics: [
      { id: 't0', topic: 'A', description: '', chapters: [{ id: 'c0', title: '', summary: '', transcript: '', startTime: 0, endTime: 100 }] },
      { id: 't1', topic: 'B', description: '', chapters: [{ id: 'c1', title: '', summary: '', transcript: '', startTime: 100, endTime: 200 }] },
      { id: 't2', topic: 'C', description: '', chapters: [{ id: 'c2', title: '', summary: '', transcript: '', startTime: 200, endTime: 300 }] },
    ],
  } satisfies VideoBreakdown;

  it('finds the topics whose chapters overlap the answer span', () => {
    expect(goldTopics(bd, { start: 90, end: 120 })).toEqual([0, 1]);
    expect(goldTopics(bd, { start: 400, end: 420 })).toEqual([2]); // outside every chapter: nearest
  });

  it('scores routing on how much of the answer span the selected topics cover', () => {
    // The span 90-200 s grazes topic 0 but is mostly in topic 1.
    expect(scoreRouting(bd, [1], { start: 90, end: 200 })).toMatchObject({ gold: [0, 1], hit: true, precision: 1 });
    expect(scoreRouting(bd, [1], { start: 90, end: 200 }).coverage).toBeCloseTo(100 / 110, 10);
    expect(scoreRouting(bd, [0, 2], { start: 120, end: 180 })).toMatchObject({ coverage: 0, precision: 0, hit: false });
    expect(scoreRouting(bd, [2], { start: 400, end: 420 })).toMatchObject({ hit: true }); // outside every chapter: nearest topic
  });

  it('samples the chapters at 1/6, 1/2 and 5/6 of the video', () => {
    expect(sampleChapters(bd, 300).map((c) => c.id)).toEqual(['c0', 'c1', 'c2']);
  });
});

describe('cost', () => {
  it('prices input, cached input and output', () => {
    expect(costOf('gpt-6-luna', usage({ inputTokens: 200_000, cachedInputTokens: 80_000, outputTokens: 100_000 })))
      .toBeCloseTo(0.12 * 0.10 + 0.08 * 0.01 + 0.1 * 0.50, 10);
  });

  it('uses the long-context rates above 272K input tokens', () => {
    expect(costOf('gpt-6.1-terra', usage({ inputTokens: 300_000, outputTokens: 1_000 })))
      .toBeCloseTo(0.3 * 2.00 + 0.001 * 7.50, 10);
  });

  it('adds $10 per 1k web searches, plus the 8K-token block for gpt-4.1-mini', () => {
    expect(costOf('gpt-6-luna', usage({ webSearchCalls: 2 }))).toBeCloseTo(0.02, 10);
    expect(costOf('gpt-4.1-mini', usage({ webSearchCalls: 1 }))).toBeCloseTo(0.01 + 8_000 * 0.40 / 1e6, 10);
  });

  it('refuses a model without a price rather than reporting $0', () => {
    expect(() => costOf('gpt-unknown', usage())).toThrow(/No price/);
  });

  it('estimates more for reasoning effort and for longer videos', () => {
    const calls = pipelineCalls(10_000, 900);
    expect(costOfEstimate('gpt-6-luna', 'medium', calls)).toBeGreaterThan(costOfEstimate('gpt-6-luna', 'low', calls));
    expect(costOfEstimate('gpt-6-luna', 'low', pipelineCalls(60_000, 7200))).toBeGreaterThan(costOfEstimate('gpt-6-luna', 'low', calls));
  });
});

describe('usage parsing', () => {
  it('reads Chat Completions usage, including cached and reasoning tokens', () => {
    const body = JSON.stringify({ usage: { prompt_tokens: 100, completion_tokens: 30, prompt_tokens_details: { cached_tokens: 64 }, completion_tokens_details: { reasoning_tokens: 20 } } });
    expect(parseUsage(body)).toEqual(usage({ inputTokens: 100, cachedInputTokens: 64, outputTokens: 30, reasoningTokens: 20 }));
  });

  it('reads the usage chunk of a Chat Completions stream', () => {
    const sse = [
      { choices: [{ delta: { content: 'Hi' } }] },
      { choices: [], usage: { prompt_tokens: 9, completion_tokens: 2 } },
    ].map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
    expect(parseUsage(sse)).toMatchObject({ inputTokens: 9, outputTokens: 2 });
  });

  it('counts hosted web-search calls in a Responses body', () => {
    const body = JSON.stringify({
      output: [{ type: 'web_search_call' }, { type: 'web_search_call' }, { type: 'message' }],
      usage: { input_tokens: 5000, output_tokens: 400, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 100 } },
    });
    expect(parseUsage(body)).toEqual(usage({ inputTokens: 5000, outputTokens: 400, reasoningTokens: 100, webSearchCalls: 2 }));
  });
});

describe('cache keys and retries', () => {
  it('hashes requests independently of key order', () => {
    expect(requestKey('/chat/completions', { a: 1, b: { c: 2, d: 3 } })).toBe(requestKey('/chat/completions', { b: { d: 3, c: 2 }, a: 1 }));
    expect(requestKey('/chat/completions', { a: 1 })).not.toBe(requestKey('/chat/completions', { a: 2 }));
  });

  it('spots the corrective retry in both APIs', () => {
    const retry = 'Your previous response failed validation:\n...';
    expect(isRetryRequest({ messages: [{ role: 'user', content: 'p' }, { role: 'user', content: retry }] })).toBe(true);
    expect(isRetryRequest({ input: [{ role: 'user', content: [{ type: 'input_text', text: retry }] }] })).toBe(true);
    expect(isRetryRequest({ messages: [{ role: 'user', content: 'p' }] })).toBe(false);
  });
});

describe('caching fetch', () => {
  const Schema = z.object({ title: z.string().min(3) });
  let dir: string;
  let networkCalls: number;
  let replies: string[];

  const fakeNetwork = (async (_url: string | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    const text = replies[Math.min(networkCalls++, replies.length - 1)];
    return new Response(JSON.stringify({
      id: 'x', object: 'chat.completion', created: 0, model: body.model,
      choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 1_000, completion_tokens: 100, completion_tokens_details: { reasoning_tokens: 40 } },
    }), { headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;

  const newSpend = (budgetUsd = 1): Spend => ({ budgetUsd, spentUsd: 0, newCalls: 0, replayedCalls: 0 });
  const call = (model = 'gpt-6-luna', step = 'titleOverview') =>
    runStep({ videoId: 'vid', model, step }, () => generateStructured('titleAndOverview', Schema, 'same prompt', { name: 't' }));

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'notetube-evals-'));
    process.env.EVAL_CACHE_DIR = dir;
  });
  afterAll(() => {
    delete process.env.EVAL_CACHE_DIR;
    rmSync(dir, { recursive: true, force: true });
  });
  afterEach(() => {
    setLLMFetch(undefined);
    delete process.env.LLM_MODEL;
  });

  it('pays for a call once and replays it from the cache afterwards', async () => {
    networkCalls = 0;
    replies = [JSON.stringify({ title: 'Cached title' })];
    const spend = newSpend();
    installCachingFetch({ spend, realFetch: fakeNetwork });

    const first = await call();
    const second = await call();

    expect(first).toMatchObject({ ok: true, value: { title: 'Cached title' }, calls: 1, retries: 0, reasoningTokens: 40 });
    expect(second).toMatchObject({ ok: true, value: { title: 'Cached title' }, newCostUsd: 0 });
    expect(second.costUsd).toBeCloseTo(first.costUsd, 12); // the report still shows what it cost
    expect(networkCalls).toBe(1);
    expect(spend).toMatchObject({ newCalls: 1, replayedCalls: 1 });
    expect(spend.spentUsd).toBeCloseTo(costOf('gpt-6-luna', usage({ inputTokens: 1_000, outputTokens: 100 })), 12);
  });

  it('records the corrective retry', async () => {
    networkCalls = 0;
    replies = [JSON.stringify({ title: 'x' }), JSON.stringify({ title: 'Long enough' })];
    installCachingFetch({ spend: newSpend(), realFetch: fakeNetwork });
    const r = await call('gpt-6-luna', 'retryStep');
    expect(r).toMatchObject({ ok: true, calls: 2, retries: 1, value: { title: 'Long enough' } });
  });

  it('counts attempts the SDK retried, and keeps them on replay', async () => {
    networkCalls = 0;
    replies = [JSON.stringify({ title: 'After a 500' })];
    let failedOnce = false;
    const flaky = (async (url: string | URL, init?: RequestInit) => {
      if (!failedOnce) { failedOnce = true; return new Response('{"error":{"message":"boom"}}', { status: 500 }); }
      return fakeNetwork(url, init);
    }) as typeof fetch;
    installCachingFetch({ spend: newSpend(), realFetch: flaky });
    const first = await call('gpt-6-luna', 'flaky');
    const replay = await call('gpt-6-luna', 'flaky');
    expect(first).toMatchObject({ ok: true, calls: 1, failedAttempts: 1 });
    expect(replay).toMatchObject({ ok: true, failedAttempts: 1, newCostUsd: 0 });
    expect(replay.latencyMs).toBe(first.latencyMs);
  }, 15_000);

  it('refuses new calls once the budget is spent, without retrying', async () => {
    networkCalls = 0;
    replies = [JSON.stringify({ title: 'Never sent' })];
    const spend = newSpend(0);
    installCachingFetch({ spend, realFetch: fakeNetwork });
    const r = await call('gpt-6-luna', 'overBudget');
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/budget/);
    expect(networkCalls).toBe(0);
    expect(spend.stopped).toMatch(/budget/);
  });

  it('refuses a call that uses a different model than the step expects', async () => {
    networkCalls = 0;
    installCachingFetch({ spend: newSpend(), realFetch: fakeNetwork });
    process.env.LLM_MODEL = 'gpt-6.1-terra';
    const r = await call('gpt-6-luna', 'wrongModel');
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/expected model gpt-6-luna/);
    expect(networkCalls).toBe(0);
  });
});

describe('judge prompts', () => {
  it("don't depend on the order the app shuffled the choices into", () => {
    const a = quizJudgePrompt('t', 'Topic', [{ question: 'Q?', choices: ['b', 'a', 'd', 'c'], correct: 'a' }]);
    const b = quizJudgePrompt('t', 'Topic', [{ question: 'Q?', choices: ['d', 'c', 'a', 'b'], correct: 'a' }]);
    expect(a.prompt).toBe(b.prompt);
    expect(a.expected).toEqual([{ itemId: 'q1', criterion: 'answer_correct' }, { itemId: 'q1', criterion: 'answerable' }]);
  });
});

describe('human review', () => {
  const j = (id: string, category: Judgment['category']): Judgment => ({
    id, category, videoId: 'v', model: 'm', judgeModel: 'jm', item: 'i', criterion: 'c', score: 3, reason: 'r', judged: '', evidence: '',
  });
  const pool = ['breakdown', 'chapters', 'quiz', 'chat', 'readings'].flatMap((c) =>
    Array.from({ length: 10 }, (_, i) => j(`${c}-${i}`, c as Judgment['category'])));

  it('samples deterministically and spreads across categories', () => {
    const a = sampleJudgments(pool, 20);
    expect(a.map((x) => x.id)).toEqual(sampleJudgments([...pool].reverse(), 20).map((x) => x.id));
    for (const c of ['breakdown', 'chapters', 'quiz', 'chat', 'readings']) expect(a.filter((x) => x.category === c)).toHaveLength(4);
  });

  it('parses quoted CSV fields', () => {
    expect(parseCsv('a,b,c\n"x, y","say ""hi""",\n')).toEqual([['a', 'b', 'c'], ['x, y', 'say "hi"', '']]);
  });

  it('measures agreement', () => {
    const a = agreementFrom([
      { category: 'quiz', judge: 5, human: 5 },
      { category: 'quiz', judge: 4, human: 3 },
      { category: 'chat', judge: 2, human: 5 },
    ]);
    expect(a).toMatchObject({ rated: 3, exact: 1, within1: 2, passAgree: 1 });
    expect(a.byCategory.quiz).toEqual({ rated: 2, exact: 1, within1: 2 });
    expect(a.judgeScores).toEqual({ 5: 1, 4: 1, 2: 1 });
  });

  it('picks the lowest scores, breaking ties the same way whatever the input order', () => {
    const scored = pool.map((x, i) => ({ ...x, score: i === 7 ? 1 : i % 3 === 0 ? 3 : 5 }));
    const low = lowestJudgments(scored, 5);
    expect(low.map((x) => x.score)).toEqual([1, 3, 3, 3, 3]);
    expect(low[0].id).toBe(scored[7].id);
    expect(lowestJudgments([...scored].reverse(), 5).map((x) => x.id)).toEqual(low.map((x) => x.id));
  });

  it("pairs hand scores with the judge's current score, even if the item was re-judged under a new id", () => {
    const current = [
      { ...j('same-id', 'quiz'), item: 'topic 1 q1', criterion: 'answerable', score: 5 },
      { ...j('new-id', 'chat'), item: 'question 2', criterion: 'grounded', score: 3 },
    ];
    const row = (judgmentId: string, category: string, item: string, criterion: string, exportedScore: number) =>
      ({ reviewId: judgmentId, judgmentId, category, criterion, videoId: 'v', model: 'm', item, exportedScore, human: 4 });
    const { paired, changed, missing } = pairWithCurrentScores([
      row('same-id', 'quiz', 'topic 1 q1', 'answerable', 5),
      row('old-id', 'chat', 'question 2', 'grounded', 5), // re-judged: new id, new score
      row('gone', 'chat', 'question 9', 'grounded', 4),
    ], () => current);
    expect(paired).toEqual([{ category: 'quiz', judge: 5, human: 4 }, { category: 'chat', judge: 3, human: 4 }]);
    expect(changed).toEqual(['old-id (judge 5 -> 3)']);
    expect(missing).toEqual(['gone']);
  });
});

describe('transcript helpers', () => {
  const segs = Array.from({ length: 100 }, (_, i) => ({ text: `word${i} `.repeat(20), startMs: i * 10_000, endMs: (i + 1) * 10_000 }));

  it('keeps both ends of an over-long range', () => {
    const text = transcriptRange(segs, 0, 1000, 2_000);
    expect(text.length).toBeLessThan(2_200);
    expect(text).toContain('word0');
    expect(text).toContain('word99');
    expect(text).toContain('characters omitted');
  });

  it('tells English from other languages', () => {
    expect(englishScore('So the idea is that we take the vector and we scale it by a number')).toBeGreaterThan(0.25);
    expect(englishScore('Die Idee ist, dass wir den Vektor nehmen und ihn mit einer Zahl skalieren')).toBeLessThan(0.1);
  });
});

describe('reading link checks', () => {
  it('spots bot-check pages and video links', async () => {
    const { isBotCheck, isVideoUrl } = await import('../evals/checks');
    const base = { url: 'https://x.org', ok: true, status: 200, checkedAt: '' };
    expect(isBotCheck({ ...base, pageTitle: 'Client Challenge', snippet: 'A required part of this site couldn’t load.' })).toBe(true);
    expect(isBotCheck({ ...base, pageTitle: 'Vectors in the Plane', snippet: 'A vector is a quantity with magnitude and direction.' })).toBe(false);
    expect(isVideoUrl('https://www.khanacademy.org/math/linear-algebra/vectors-and-spaces/vectors/v/intro-to-vectors')).toBe(true);
    expect(isVideoUrl('https://youtu.be/abc')).toBe(true);
    expect(isVideoUrl('https://www.khanacademy.org/math/linear-algebra/vectors-and-spaces/vectors/a/vector-intro')).toBe(false);
    expect(isVideoUrl('https://doc.rust-lang.org/book/')).toBe(false);
  });
});

describe('quiz judging sample', () => {
  it('judges at most 8 questions, the same ones on every run', async () => {
    const { sampleQuizQuestions } = await import('../evals/judge/run');
    const counts = [3, 4, 2, 5, 3];
    const a = sampleQuizQuestions(counts, 'quiz-sample|vid|gpt-6-luna');
    expect(a).toHaveLength(8);
    expect(sampleQuizQuestions(counts, 'quiz-sample|vid|gpt-6-luna')).toEqual(a);
    expect(new Set(a.map(([t, q]) => `${t}.${q}`)).size).toBe(8);
    for (const [t, q] of a) expect(q).toBeLessThan(counts[t]);
    expect(sampleQuizQuestions([2, 1], 'x')).toEqual([[0, 0], [0, 1], [1, 0]]); // fewer than 8: all of them
  });
});
