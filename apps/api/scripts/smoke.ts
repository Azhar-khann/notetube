/**
 * Real-API smoke test for the LLM layer and the video pipeline.
 *
 *   pnpm --filter @notetube/api smoke [youtubeVideoId]
 *
 * Uses OPENAI_API_KEY and SCRAPE_CREATORS_API_KEY from apps/api/.env and costs
 * real money (a few cents per model). Never touches the database or HTTP API.
 * Models default to gpt-6-luna and gpt-6.1-terra; override with
 * SMOKE_MODELS=model1,model2. Exits non-zero if anything failed.
 */
import 'dotenv/config'; // must stay first: later imports read env at load time
import { z } from 'zod';
import logger from '../lib/logger';
import {
  generateStructured, generateStructuredWithWebSearch, generateText, onLLMUsage, streamText,
  type LLMTask, type UsageRecord,
} from '../lib/llm';
import { STRUCTURED_OUTPUT_SCHEMAS } from '../lib/llmSchemas';
import { LLMTopicReadingsSchema } from '../routes/readings/types';
import { fetchVideoDetails, fetchVideoDetailsFromScrapeCreators, fetchVideoDetailsFromYouTube } from '../routes/videos/services/fetchDetails';
import { generateVideoBreakdown } from '../routes/videos/services/generateVideoBreakdown';
import { generateSimplifiedChapters } from '../routes/videos/services/generateSimplifiedChapters';
import { generateVideoDescription } from '../routes/videos/services/generateVideoDescription';
import { enhanceTitleAndOverview } from '../routes/breakdown/services/enhanceTitleAndOverview';
import { enhanceMainTopic } from '../routes/breakdown/services/enhanceMainTopic';
import { generateKeyTakeaways } from '../routes/breakdown/services/generateKeyTakeaways';
import { generateMindMap } from '../routes/breakdown/services/generateMindMap';
import { generateTopicQuestions } from '../routes/quiz/services/generateTopicQuestions';
import { selectRelevantTopics, streamChatResponse } from '../routes/messages/services/generateResponse';
import type { VideoBreakdown, VideoDetails, Topic } from '../routes/videos/types';

const VIDEO_ID = process.argv[2] || process.env.SMOKE_VIDEO_ID || 'Uj3_KqkI9Zo'; // TED-Ed, "The Infinite Hotel Paradox" (~6 min)
const MODELS = (process.env.SMOKE_MODELS || 'gpt-6-luna,gpt-6.1-terra').split(',').map((m) => m.trim()).filter(Boolean);

logger.level = 'warn'; // keep retry warnings, drop pipeline info logs

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const usage: UsageRecord[] = [];
onLLMUsage((u) => usage.push(u));

let failures = 0;
const out: string[] = [];
const line = (s = '') => out.push(s);

/** Never let a credential reach the report. */
const scrub = (s: string) =>
  s.replace(/\b(sk-[A-Za-z0-9_*-]{6,}|(?:pk|sk)_(?:test|live)_[A-Za-z0-9]+|lsv2_[A-Za-z0-9_]+|whsec_[A-Za-z0-9+/=]+)/g, '[redacted]');

const errText = (e: unknown) => scrub(String((e as Error)?.message ?? e)).replace(/\s+/g, ' ').slice(0, 400);

interface Result<T> { ok: boolean; ms: number; attempts: number; value?: T; error?: string }

/** Run one step; attempts = LLM calls that reported usage while it ran (1 = no retry). */
async function step<T>(fn: () => Promise<T>): Promise<Result<T>> {
  const before = usage.length;
  const start = Date.now();
  try {
    const value = await fn();
    return { ok: true, ms: Date.now() - start, attempts: usage.length - before, value };
  } catch (e) {
    failures++;
    return { ok: false, ms: Date.now() - start, attempts: usage.length - before, error: errText(e) };
  }
}

const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const pad = (s: string, n: number) => (s.length >= n ? s : s + ' '.repeat(n - s.length));

function row(name: string, r: Result<unknown>, note = '') {
  const status = r.ok ? 'PASS' : 'FAIL';
  const retry = r.attempts > 1 ? `retried (${r.attempts} calls)` : r.attempts === 1 ? 'first try' : r.ok ? 'no LLM call' : '-';
  line(`  ${pad(name, 28)} ${pad(status, 5)} ${pad(secs(r.ms), 7)} ${pad(retry, 20)} ${r.ok ? note : r.error}`);
}

async function collect(stream: AsyncIterable<string>): Promise<string> {
  let text = '';
  for await (const t of stream) text += t;
  return text;
}

/** Chapters must start at 0, end at the video duration, and touch with no gaps or overlaps. */
function coverage(chapters: { start: number; end: number }[], duration: number): string {
  if (chapters.length === 0) return 'FAIL: no chapters';
  const sorted = [...chapters].sort((a, b) => a.start - b.start);
  const issues: string[] = [];
  if (sorted[0].start !== 0) issues.push(`first chapter starts at ${sorted[0].start}s`);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].end;
    const cur = sorted[i].start;
    if (cur > prev) issues.push(`gap ${prev}s→${cur}s`);
    if (cur < prev) issues.push(`overlap at ${cur}s (previous ends ${prev}s)`);
  }
  const last = sorted[sorted.length - 1].end;
  if (last !== duration) issues.push(`last chapter ends at ${last}s, video is ${duration}s`);
  return issues.length === 0
    ? `OK (${sorted.length} chapters, 0–${duration}s, no gaps or overlaps)`
    : `ISSUES (${sorted.length} chapters): ${issues.join('; ')}`;
}

const preview = (s: string, n = 90) => JSON.stringify(s.replace(/\s+/g, ' ').trim().slice(0, n));

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

async function compareFetchers() {
  line('== Transcript sources (same video) ==');
  const hasKey = !!process.env.SCRAPE_CREATORS_API_KEY;
  const paid = hasKey
    ? await step(() => fetchVideoDetailsFromScrapeCreators(VIDEO_ID))
    : { ok: false, ms: 0, attempts: 0, error: 'skipped: SCRAPE_CREATORS_API_KEY unset' };
  const free = await step(() => fetchVideoDetailsFromYouTube(VIDEO_ID));
  const describe = (name: string, r: Result<VideoDetails>) => {
    if (!r.ok) return line(`  ${pad(name, 28)} FAIL  ${secs(r.ms)}  ${r.error}`);
    const v = r.value!;
    line(`  ${pad(name, 28)} OK    ${pad(secs(r.ms), 7)} title=${JSON.stringify(v.title)} channel=${JSON.stringify(v.channel)} duration=${v.duration}s segments=${v.transcript.length}`);
  };
  line('  (the app calls fetchVideoDetails: free captions first, Scrape Creators only if they fail and the key is set)');
  describe('Scrape Creators', paid);
  describe('YouTube captions (free)', free);
  if (paid.ok && free.ok) {
    const a = paid.value!, b = free.value!;
    const flags: string[] = [];
    if (a.title !== b.title) flags.push('titles differ');
    if (a.channel !== b.channel) flags.push('channels differ');
    const dd = Math.abs(a.duration - b.duration);
    if (dd > 10 || dd > 0.05 * Math.max(a.duration, b.duration)) flags.push(`duration differs by ${dd}s`);
    const sd = Math.abs(a.transcript.length - b.transcript.length);
    if (sd > 0.25 * Math.max(a.transcript.length, b.transcript.length)) flags.push(`segment count differs by ${sd}`);
    line(`  Comparison: ${flags.length ? 'BIG DIFFERENCE: ' + flags.join('; ') : `consistent (duration Δ ${dd}s, segments Δ ${sd})`}`);
    if (a.duration >= 600) line(`  NOTE: video is ${a.duration}s, longer than the intended 10 minutes`);
  }
  line();
}

async function runModel(model: string) {
  process.env.LLM_MODEL = model; // modelFor() reads this on every call
  const usageStart = usage.length;
  line(`== Model: ${model} ==`);

  // a. Every structured-output schema
  line('-- a. generateStructured, one call per schema --');
  for (const [task, schema] of Object.entries(STRUCTURED_OUTPUT_SCHEMAS) as [LLMTask, z.ZodType][]) {
    const prompt =
      `Return a small but valid example of the "${task}" output of an app that turns educational YouTube videos into lessons. ` +
      `Use a short lesson about binary search as the subject, keep every array to 1-2 items, and keep strings short. ` +
      `The result must satisfy this JSON Schema, including its length and range limits:\n${JSON.stringify(z.toJSONSchema(schema, { unrepresentable: 'any' }))}`;
    const r = await step(() => generateStructured(task, schema, prompt, { name: `smoke_${task}` }));
    row(task, r, r.ok ? preview(JSON.stringify(r.value), 70) : '');
  }

  // b. Text, streaming and web search
  line('-- b. text, streaming, web search --');
  const text = await step(() => generateText('videoDescription', 'In one sentence, what is binary search?'));
  row('generateText', text, text.ok ? preview(text.value!) : '');
  const streamed = await step(() =>
    collect(streamText('chat', [['system', 'You are a concise tutor.'], ['user', 'Explain recursion in two sentences.']]))
  );
  row('streamText', streamed, streamed.ok ? preview(streamed.value!) : '');
  const readings = await step(() =>
    generateStructuredWithWebSearch(
      'readings',
      LLMTopicReadingsSchema,
      `Use web search to find exactly 3 real, publicly accessible readings (articles or tutorials, no paywall) about the binary search algorithm for a computer science student.
Return ONLY a JSON object, no markdown, in this shape:
{"description": "20-400 characters on what these readings cover",
 "readings": [{"title": "4-300 chars", "url": "https://...", "source": "site or publisher", "readMinutes": 5,
   "excerpt": "20-600 character summary", "tags": ["up to 5 tags"], "sourceAuthority": "high" | "medium" | "unknown",
   "authorCredentials": "optional, up to 200 chars", "learningOutcomes": ["up to 3, each up to 200 chars"]}]}`
    )
  );
  row('webSearch (readings)', readings, readings.ok ? readings.value!.readings.map((x) => new URL(x.url).hostname).join(', ') : '');

  // c. Pipeline on one real video, no DB
  line(`-- c. pipeline on ${VIDEO_ID} (no database, no HTTP API) --`);
  const details = await step(() => fetchVideoDetails(VIDEO_ID));
  row('fetchVideoDetails', details, details.ok ? `${details.value!.duration}s, ${details.value!.transcript.length} segments` : '');
  if (!details.ok) return finishModel(model, usageStart, 'pipeline stopped: no video details');
  const v = details.value!;

  const breakdown = await step(() => generateVideoBreakdown(v.transcript, v.title, v.duration));
  const bd: VideoBreakdown | undefined = breakdown.value;
  const chapterCount = bd?.topics.reduce((n, t) => n + t.chapters.length, 0);
  row('generateVideoBreakdown', breakdown, bd ? `${bd.topics.length} topics, ${chapterCount} chapters` : '');
  if (!bd || bd.topics.length === 0) return finishModel(model, usageStart, 'pipeline stopped: no breakdown');

  const simplified = await step(() => generateSimplifiedChapters(bd.topics));
  const topics: Topic[] | undefined = simplified.value;
  row('generateSimplifiedChapters', simplified, topics ? `${topics.reduce((n, t) => n + t.chapters.length, 0)} chapters` : '');

  const desc = await step(() => generateVideoDescription(bd.overallSummary));
  row('generateVideoDescription', desc, desc.ok ? preview(desc.value!) : '');
  const titleOverview = await step(() => enhanceTitleAndOverview(v.title, bd.overallSummary));
  row('enhanceTitleAndOverview', titleOverview, titleOverview.ok ? preview(titleOverview.value!.title) : '');
  const mainTopic = await step(() => enhanceMainTopic(bd.topics[0]));
  row('enhanceMainTopic (topic 1)', mainTopic, mainTopic.ok ? `${mainTopic.value!.subtopics.length} subtopics` : '');
  const takeaways = await step(() => generateKeyTakeaways(bd, v.title));
  row('generateKeyTakeaways', takeaways, takeaways.ok ? `${takeaways.value!.length} takeaways` : '');
  const mindMap = await step(() => generateMindMap(bd, v.title));
  row('generateMindMap', mindMap, mindMap.ok ? preview(mindMap.value!.mainNode.name) : '');
  const quiz = await step(() => generateTopicQuestions(bd.topics[0]));
  row('generateTopicQuestions (t1)', quiz, quiz.ok ? `${quiz.value!.questions.length} questions` : '');

  const question = `What is the main idea of "${v.title}", and how does the example work?`;
  const routing = await step(() => selectRelevantTopics(question, [], bd));
  // selectRelevantTopics swallows its own errors and returns [], so an empty result is a failure here.
  if (routing.ok && routing.value!.length === 0) { routing.ok = false; routing.error = 'returned no topics (errors are swallowed; see warnings above)'; failures++; }
  row('selectRelevantTopics', routing, routing.ok ? `topics ${JSON.stringify(routing.value)}` : '');
  const chat = await step(() => collect(streamChatResponse(question, [], bd, routing.value ?? [])));
  row('streamChatResponse', chat, chat.ok ? `${chat.value!.length} chars ${preview(chat.value!, 60)}` : '');
  line('  generateOrReuseTitle (quiz)  SKIP  needs the database (its schema is covered in section a)');

  line('-- chapter coverage --');
  line(`  breakdown chapters:  ${coverage(bd.topics.flatMap((t) => t.chapters.map((c) => ({ start: c.startTime, end: c.endTime }))), v.duration)}`);
  if (topics) {
    line(`  simplified chapters: ${coverage(topics.flatMap((t) => t.chapters.map((c) => ({ start: c.timestamp, end: c.timestamp + c.duration }))), v.duration)}`);
  }
  finishModel(model, usageStart);
}

function finishModel(model: string, usageStart: number, note?: string) {
  if (note) { line(`  ${note}`); failures++; }
  const mine = usage.slice(usageStart);
  const input = mine.reduce((n, u) => n + u.inputTokens, 0);
  const output = mine.reduce((n, u) => n + u.outputTokens, 0);
  const models = [...new Set(mine.map((u) => u.model))].join(', ');
  line(`-- d. tokens for ${model}: input ${input.toLocaleString('en-US')}, output ${output.toLocaleString('en-US')} (${mine.length} LLM calls, models seen: ${models || 'none'})`);
  line();
}

async function main() {
  const started = Date.now();
  line('NOTETUBE SMOKE TEST');
  line(`video: https://www.youtube.com/watch?v=${VIDEO_ID}   models: ${MODELS.join(', ')}   reasoning effort: ${process.env.LLM_REASONING_EFFORT || 'low'}`);
  line();
  await compareFetchers();
  for (const model of MODELS) await runModel(model);
  line(`== Summary: ${failures === 0 ? 'ALL PASSED' : `${failures} FAILURE(S)`} in ${secs(Date.now() - started)} ==`);
  console.log('\n' + out.join('\n'));
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((e) => {
  console.error('smoke test crashed:', errText(e));
  process.exitCode = 2;
});
