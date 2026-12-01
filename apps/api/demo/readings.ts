// Must be the first import: the eval environment (dotenv, LangSmith project) is set before lib/llm.ts loads.
import '../evals/env';

/**
 * Readings for every topic of the demo videos. The app makes readings for each topic of a
 * video (routes/readings/services/generateReadings.ts), but the evals made them only for the
 * first topic (web search is billed per call). This makes the rest once, with the app's own
 * generator and the demo's model, and saves them in the eval cache for pnpm demo:seed:
 *
 *   pnpm --filter @notetube/api demo:readings                  # cost estimate only; spends nothing
 *   pnpm --filter @notetube/api demo:readings --run [--cap 6]   # generate what's missing, never past $cap
 *
 * Calls go through the eval harness (evals/cache.ts): each one is cached by its request, so a
 * second --run replays what's saved for free, and its cost is counted with the web searches it
 * made. Every reading's link is then checked as the evals check them; pnpm demo:seed drops
 * confirmed-broken ones (404, 410, DNS errors).
 */
import { parseArgs } from 'node:util';
import { installCachingFetch, type Spend } from '../evals/cache';
import { captureAppLogs, runStep } from '../evals/context';
import { checkUrl } from '../evals/checks';
import { cachePath, readJson, writeJson } from '../evals/util';
import type { PipelineResult } from '../evals/pipeline';
import { isDemoMode } from '../lib/demoMode';
import { buildTopicContext } from '../routes/readings/services/buildTopicContext';
import { generateTopicReadings } from '../routes/readings/services/generateTopicReadings';
import type { VideoDetails } from '../routes/videos/types';
import { DEMO_MODEL, DEMO_VIDEO_IDS } from './content';
import { topicReadingsCacheFile, type CachedTopicReadings } from './generated';

/** What every --run so far has spent on new calls, so --cap covers them all, not just this run. */
const spendFile = () => cachePath('demo', 'readings-spend.json');

/**
 * Calls at a time. Each request counts its possible output against OpenAI's tokens-per-minute
 * limit, so a few at once is the most that fits; topics are started only when a slot is free, so
 * the SDK's 2-minute timeout never runs while a call waits. The cap stops new calls early enough
 * that the ones in flight can't pass it.
 */
const IN_FLIGHT = 2;
/** More than any readings call has cost so far ($0.037-0.058, retries included). */
const MAX_CALL_USD = 0.08;

interface VideoPlan {
  youtubeId: string;
  title: string;
  result: PipelineResult;
  cached: CachedTopicReadings;
  missing: number[]; // topic indexes still without readings
}

function plan(): VideoPlan[] {
  return DEMO_VIDEO_IDS.map((youtubeId) => {
    const result = readJson<PipelineResult>(cachePath('outputs', youtubeId, `${DEMO_MODEL}.json`));
    const title = readJson<{ details: VideoDetails }>(cachePath('transcripts', `${youtubeId}.json`))?.details.title;
    if (!result?.steps.breakdown.value || !title) throw new Error(`${youtubeId}: no cached ${DEMO_MODEL} output or transcript (run pnpm eval first)`);
    const cached = readJson<CachedTopicReadings>(topicReadingsCacheFile(youtubeId)) ?? {
      youtubeId, model: DEMO_MODEL, effort: result.effort, topics: [], readingUrls: [],
    };
    const done = new Set(cached.topics.filter((t) => t.step.ok).map((t) => t.index));
    const missing = result.steps.breakdown.value.topics.map((_, i) => i).filter((i) => i > 0 && !done.has(i));
    return { youtubeId, title, result, cached, missing };
  });
}

function spentBefore(videos: VideoPlan[]): number {
  const saved = readJson<{ spentUsd: number }>(spendFile());
  if (saved) return saved.spentUsd;
  // Before this file existed: what the saved topics' calls cost when they were made.
  return videos.reduce((usd, v) => usd + v.cached.topics.reduce((n, t) => n + t.step.newCostUsd, 0), 0);
}

/** From what the evals' readings calls (one per video, same generator and model) actually cost. */
function estimate(videos: VideoPlan[], topics: number) {
  const costs = videos.map((v) => v.result.steps.readings?.costUsd ?? 0).filter((c) => c > 0);
  const mean = costs.reduce((a, b) => a + b, 0) / costs.length;
  return { typical: mean * topics, high: Math.max(...costs) * topics, perTopic: { mean, min: Math.min(...costs), max: Math.max(...costs) } };
}

/** Generate one topic's readings and save it into its video's file straight away. */
async function generateTopic(video: VideoPlan, index: number, spend: Spend, spentBeforeUsd: number) {
  const breakdown = video.result.steps.breakdown.value!;
  const topic = breakdown.topics[index];
  const step = await runStep({ videoId: video.youtubeId, model: DEMO_MODEL, step: 'readings', item: String(index) }, () =>
    generateTopicReadings(buildTopicContext(topic), video.title, breakdown.overallSummary)
  );
  video.cached.topics = [...video.cached.topics.filter((t) => t.index !== index), { index, topic: topic.topic, step }]
    .sort((a, b) => a.index - b.index);
  writeJson(topicReadingsCacheFile(video.youtubeId), video.cached);
  const total = `$${(spentBeforeUsd + spend.spentUsd).toFixed(2)} spent in all`;
  console.log(step.ok
    ? `  ${video.youtubeId} topic ${index}: ${step.value!.readings.length} readings (${total})`
    : `  ${video.youtubeId} topic ${index} failed: ${step.error}`);
}

/** Run the tasks IN_FLIGHT at a time, each starting only when one finishes. */
async function pool(tasks: (() => Promise<void>)[]) {
  const queue = [...tasks];
  await Promise.all(Array.from({ length: IN_FLIGHT }, async () => {
    for (let task = queue.shift(); task; task = queue.shift()) await task();
  }));
}

/** Check every reading's link (evals/checks.ts caches each check); returns how many links each way. */
async function checkLinks(video: VideoPlan) {
  const urls = [...new Set(video.cached.topics.flatMap((t) => t.step.value?.readings.map((r) => r.url) ?? []))];
  video.cached.readingUrls = [];
  for (const url of urls) video.cached.readingUrls.push(await checkUrl(url));
  writeJson(topicReadingsCacheFile(video.youtubeId), video.cached);
  return video.cached.readingUrls;
}

async function main() {
  const { values: args } = parseArgs({ options: { run: { type: 'boolean', default: false }, cap: { type: 'string', default: '6' } } });
  const cap = Number(args.cap);
  if (!(cap > 0)) throw new Error('--cap must be a positive number of dollars');

  const videos = plan();
  const spentBeforeUsd = spentBefore(videos);
  const topics = videos.reduce((n, v) => n + v.missing.length, 0);
  const allTopics = videos.reduce((n, v) => n + v.result.steps.breakdown.value!.topics.length, 0);
  const est = estimate(videos, topics);
  console.log(`Model: ${DEMO_MODEL}, reasoning effort ${videos[0].result.effort}, the app's readings generator with web search.`);
  console.log(`Topics: ${allTopics} across ${videos.length} videos; ${allTopics - topics} have readings, ${topics} don't.`);
  if (topics > 0) {
    const p = est.perTopic;
    console.log(`Per topic, from the evals' ${videos.length} readings calls: $${p.mean.toFixed(3)} on average ($${p.min.toFixed(3)}-$${p.max.toFixed(3)}).`);
    console.log(`Estimate: about $${est.typical.toFixed(2)}; $${est.high.toFixed(2)} if every topic cost the most any did.`);
    console.log(`Hard cap: $${cap.toFixed(2)} for all runs ($${spentBeforeUsd.toFixed(2)} spent so far). No new call starts once $${(cap - IN_FLIGHT * MAX_CALL_USD).toFixed(2)} is spent in all, and at most ${IN_FLIGHT} run at once.`);
  }
  if (!args.run) {
    console.log('Nothing spent. Run again with --run to generate the missing readings and check their links.');
    return;
  }
  if (isDemoMode()) throw new Error('DEMO_MODE is set, which disables model calls. Unset it to generate.');

  // The demo's model for the readings task, at the effort the evals ran it with.
  process.env.LLM_MODEL_READINGS = DEMO_MODEL;
  process.env.LLM_REASONING_EFFORT_READINGS = videos[0].result.effort;
  const spend: Spend = { budgetUsd: cap - IN_FLIGHT * MAX_CALL_USD - spentBeforeUsd, spentUsd: 0, newCalls: 0, replayedCalls: 0 };
  installCachingFetch({ spend, maxInFlight: IN_FLIGHT });
  captureAppLogs();

  if (topics > 0) {
    console.log('Generating...');
    try {
      await pool(videos.flatMap((v) => v.missing.map((index) => () => generateTopic(v, index, spend, spentBeforeUsd))));
    } finally {
      writeJson(spendFile(), { spentUsd: spentBeforeUsd + spend.spentUsd });
    }
  }
  console.log(`Spent $${spend.spentUsd.toFixed(2)} on ${spend.newCalls} new calls ($${(spentBeforeUsd + spend.spentUsd).toFixed(2)} in all); ${spend.replayedCalls} replayed from the cache.`);

  console.log('Checking links...');
  let checked = 0;
  let broken = 0;
  for (const video of videos) {
    const checks = await checkLinks(video);
    checked += checks.length;
    broken += checks.filter((c) => c.status === 404 || c.status === 410 || (c.status === undefined && /ENOTFOUND|EAI_NONAME/i.test(c.error ?? ''))).length;
  }
  console.log(`  ${checked} links checked; ${broken} confirmed broken (404/410/DNS), which pnpm demo:seed leaves out.`);

  const failed = videos.flatMap((v) => v.cached.topics.filter((t) => !t.step.ok).map((t) => `${v.youtubeId} topic ${t.index}`));
  if (spend.stopped) throw new Error(`Stopped at the cap: ${spend.stopped}. Run again with a higher --cap to finish; saved calls replay for free.`);
  if (failed.length > 0) throw new Error(`${failed.length} topic(s) failed: ${failed.join(', ')}`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
);
