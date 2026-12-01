// Must be the first import: lib/llm.ts reads OPENAI_API_KEY from the environment.
import 'dotenv/config';

/**
 * Make the demo's generated extras once, with the app's own generators, and save them in
 * the eval cache (evals/.cache/demo/) for pnpm demo:seed to read:
 *
 * - the roadmap, from DEMO_ROADMAP_GOAL (routes/roadmap/services/generateRoadmap.ts)
 * - the dashboard's recommendations, from the demo library (routes/user/services/generateRecommendations.ts)
 *
 *   pnpm --filter @notetube/api demo:generate          # cost estimate only; spends nothing
 *   pnpm --filter @notetube/api demo:generate --run    # one real gpt-6.1-terra call for each one not saved yet
 *
 * Both recommend YouTube links, so every link is checked with YouTube's oEmbed endpoint
 * (free, no key) and the result saved with it; pnpm demo:seed leaves out links that don't
 * resolve. Running --run again reuses what is saved and only rechecks links whose check
 * couldn't complete.
 */
import { cachePath, readJson, writeJson } from '../evals/util';
import { costOf, priceFor } from '../evals/pricing';
import { onLLMUsage } from '../lib/llm';
import { isDemoMode } from '../lib/demoMode';
import { generateRoadmap } from '../routes/roadmap/services/generateRoadmap';
import { generateRecommendations } from '../routes/user/services/generateRecommendations';
import type { CollectionWithVideos } from '../routes/user/types';
import type { VideoDetails } from '../routes/videos/types';
import type { PipelineResult } from '../evals/pipeline';
import { DEMO_CATEGORIES, DEMO_MODEL, DEMO_ROADMAP_GOAL } from './content';
import {
  recommendationsCacheFile, roadmapCacheFile, type CachedRecommendations, type CachedRoadmap, type LinkCheck,
} from './generated';

const EFFORT = 'low';

/** Rough cost of each generator's call, at DEMO_MODEL's prices. */
function estimates() {
  const p = priceFor(DEMO_MODEL);
  const usd = (input: number, output: number) => (input * p.input + output * p.output) / 1e6;
  return {
    // From the prompt's size (~1,050 tokens) and the schema's limits on the reply; worst case
    // adds a corrective retry that resends the reply.
    roadmap: { typical: usd(1_050, 6_000), worst: usd(1_050 + 13_500, 24_000) },
    // From the eval's web-search calls with this model (the readings step: $0.037-0.058 each),
    // plus a corrective retry in the worst case.
    recommendations: { typical: 0.05, worst: 0.12 },
  };
}

/** The demo library as the app's recommender sees it (routes/user/db.ts, getCollectionsWithVideosForRecommendations). */
function demoLibrary(): CollectionWithVideos[] {
  return DEMO_CATEGORIES.flatMap((category) =>
    category.collections.map((collection) => ({
      id: collection.title,
      collection_title: collection.title,
      collection_description: collection.description,
      subject: collection.subject,
      videos: collection.videoIds.map((id) => ({
        title: readJson<{ details: VideoDetails }>(cachePath('transcripts', `${id}.json`))?.details.title ?? id,
        description: readJson<PipelineResult>(cachePath('outputs', id, `${DEMO_MODEL}.json`))?.steps.description?.value ?? null,
      })),
    }))
  );
}

async function checkYouTubeLink(link: string): Promise<LinkCheck> {
  const checkedAt = new Date().toISOString();
  let host: string;
  try {
    host = new URL(link).hostname.replace(/^(www|m)\./, '');
  } catch {
    return { link, ok: false, status: 0, error: 'not a URL', checkedAt };
  }
  if (host !== 'youtube.com' && host !== 'youtu.be') return { link, ok: false, status: 0, error: 'not a YouTube link', checkedAt };
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link)}`, {
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      await res.body?.cancel();
      return { link, ok: false, status: res.status, checkedAt };
    }
    const body = (await res.json()) as { title?: string; author_name?: string };
    return { link, ok: true, status: res.status, title: body.title, author: body.author_name, checkedAt };
  } catch (e) {
    return { link, ok: false, error: e instanceof Error ? e.message : String(e), checkedAt };
  }
}

/** Check every link, keeping earlier results that completed; returns how many couldn't complete. */
async function checkLinks(links: string[], previous: LinkCheck[]): Promise<{ checks: LinkCheck[]; failed: number }> {
  const done = new Map(previous.filter((c) => c.status !== undefined).map((c) => [c.link, c]));
  const checks: LinkCheck[] = [];
  for (const link of links) checks.push(done.get(link) ?? (await checkYouTubeLink(link)));
  for (const c of checks.filter((c) => c.status !== undefined && !c.ok)) console.log(`  doesn't resolve: ${c.link} (${c.error ?? `HTTP ${c.status}`})`);
  const failed = checks.filter((c) => c.status === undefined).length;
  console.log(`  links: ${links.length} checked with oEmbed, ${checks.filter((c) => c.ok).length} resolve`);
  return { checks, failed };
}

/** Run one generator through lib/llm.ts with DEMO_MODEL and report what it cost. */
async function generate<T>(task: 'roadmap' | 'recommendations', run: () => Promise<T>) {
  const key = task.toUpperCase();
  process.env[`LLM_MODEL_${key}`] = DEMO_MODEL;
  process.env[`LLM_REASONING_EFFORT_${key}`] = EFFORT;
  const usage = { calls: 0, inputTokens: 0, outputTokens: 0, webSearchCalls: 0 };
  const stop = onLLMUsage((u) => {
    usage.calls++;
    usage.inputTokens += u.inputTokens;
    usage.outputTokens += u.outputTokens;
  });
  const value = await run();
  stop();
  // Cached input tokens and web searches aren't reported here, so for recommendations this
  // leaves out the search fee ($0.01 per search).
  const costUsd = costOf(DEMO_MODEL, { ...usage, cachedInputTokens: 0, reasoningTokens: 0 });
  console.log(`  ${usage.calls} call(s): ${usage.inputTokens} input and ${usage.outputTokens} output tokens, $${costUsd.toFixed(4)} in tokens`);
  const meta = { model: DEMO_MODEL, effort: EFFORT, generatedAt: new Date().toISOString(), usage, costUsd, linkChecks: [] as LinkCheck[] };
  return { value, meta };
}

async function main() {
  const run = process.argv.includes('--run');
  const est = estimates();
  let roadmap = readJson<CachedRoadmap>(roadmapCacheFile());
  let recommendations = readJson<CachedRecommendations>(recommendationsCacheFile());
  console.log(`Model: ${DEMO_MODEL}, reasoning effort ${EFFORT}.`);
  console.log(roadmap
    ? `Roadmap: saved on ${roadmap.generatedAt}; no call.`
    : `Roadmap for "${DEMO_ROADMAP_GOAL}": about $${est.roadmap.typical.toFixed(2)}, at most about $${est.roadmap.worst.toFixed(2)}.`);
  console.log(recommendations
    ? `Recommendations: saved on ${recommendations.generatedAt}; no call.`
    : `Recommendations (one web-search call): about $${est.recommendations.typical.toFixed(2)}, at most about $${est.recommendations.worst.toFixed(2)}.`);
  if (!run) {
    console.log('Nothing spent. Run again with --run to generate what is missing and check its links.');
    return;
  }
  if (isDemoMode()) throw new Error('DEMO_MODE is set, which disables model calls. Unset it to generate.');

  if (!roadmap) {
    console.log('Generating the roadmap...');
    const { value, meta } = await generate('roadmap', () => generateRoadmap(DEMO_ROADMAP_GOAL));
    roadmap = { ...meta, goal: DEMO_ROADMAP_GOAL, roadmap: value };
    writeJson(roadmapCacheFile(), roadmap);
  }
  if (!recommendations) {
    console.log('Generating the recommendations...');
    // The recommender logs and swallows its errors, returning []; treat that as a failure.
    const { value, meta } = await generate('recommendations', () => generateRecommendations(demoLibrary()));
    if (value.length === 0) throw new Error('The recommender returned nothing (see the log above); nothing was saved.');
    recommendations = { ...meta, recommendations: value };
    writeJson(recommendationsCacheFile(), recommendations);
  }

  console.log('Roadmap links:');
  const r = await checkLinks(roadmap.roadmap.topics.flatMap((t) => t.resources.map((x) => x.link)), roadmap.linkChecks);
  roadmap.linkChecks = r.checks;
  writeJson(roadmapCacheFile(), roadmap);
  console.log('Recommendation links:');
  const c = await checkLinks(recommendations.recommendations.map((x) => x.link), recommendations.linkChecks);
  recommendations.linkChecks = c.checks;
  writeJson(recommendationsCacheFile(), recommendations);

  if (r.failed + c.failed > 0) throw new Error(`${r.failed + c.failed} link check(s) couldn't complete. Run again with --run to recheck them.`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
);
