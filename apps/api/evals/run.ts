/**
 * Notetube eval harness: quality, cost and speed of the AI pipeline on a fixed
 * set of YouTube videos (evals/videos.json), compared across models.
 *
 *   pnpm eval --validate                 fetch and check every transcript (cached)
 *   pnpm eval --dry-run                  print the estimated cost and stop
 *   pnpm eval [--videos 1,4|short|<id>] [--models a,b] [--budget 5]
 *   pnpm eval --skip-judge               pipeline and automatic checks only
 *   pnpm eval --rejudge                  judge cached outputs again, no pipeline calls
 *   pnpm eval --regen-questions          write the 3 chat questions per video again (judge model)
 *   pnpm eval --export-review            write 20 judgments with evidence for a person to score
 *   pnpm eval --export-lowest            write the 10 lowest-scoring judgments the same way (cache only, no API calls)
 *   pnpm eval --agreement                score the filled-in reviews against the judge's current scores
 *   pnpm eval --report-only              rebuild RESULTS.md from the cache
 *   pnpm eval --calibrate                compare the cost estimate with cached usage
 *
 * Real OpenAI calls cost money. Every call is cached by (video, model, step,
 * hash of the request), so re-runs pay only for what changed.
 */
import { JUDGE_EFFORT, JUDGE_MODEL, droppedOverrides } from './env'; // must stay first: sets env before lib/llm.ts loads
import { readFileSync } from 'fs';
import { parseArgs } from 'util';
import { awaitAllCallbacks } from '@langchain/core/callbacks/promises';
import { isReasoningModel } from '../lib/llm';
import type { VideoDetails } from '../routes/videos/types';
import { installCachingFetch, type Spend } from './cache';
import { captureAppLogs } from './context';
import { cachedQuestions, loadQuestions } from './judge/questions';
import { judgeFingerprint, judgeOutput, loadJudgments, type JudgeResult } from './judge/run';
import { loadOutput, pipelineFingerprint, runPipeline, type PipelineResult } from './pipeline';
import { costOfEstimate, judgeCalls, pipelineCalls, priceFor, questionCalls, transcriptTokens } from './pricing';
import { allSteps, stepRecords, writeReport, type Pair, type RunMeta } from './report';
import { exportLowest, exportReview, scoreAgreement } from './review';
import { cachedTranscript, loadTranscript, validateVideo, type ValidationRow } from './transcripts';
import { cachePath, clip, errText, formatSegments, formatTime, mapLimit, readJson, sum, VIDEOS, writeJson, type EvalVideo } from './util';

const DEFAULT_MODELS = ['gpt-6-luna', 'gpt-6.1-terra'];

const { values: args } = parseArgs({
  args: process.argv.slice(2).filter((a) => a !== '--'), // `pnpm eval -- --x` passes the "--" through
  options: {
    validate: { type: 'boolean' },
    refetch: { type: 'boolean' },
    'regen-questions': { type: 'boolean' },
    models: { type: 'string' },
    videos: { type: 'string' },
    'skip-judge': { type: 'boolean' },
    rejudge: { type: 'boolean' },
    budget: { type: 'string', default: '5' },
    concurrency: { type: 'string', default: '3' },
    'dry-run': { type: 'boolean' },
    'export-review': { type: 'boolean' },
    'review-size': { type: 'string', default: '20' },
    'export-lowest': { type: 'boolean' },
    'lowest-size': { type: 'string', default: '10' },
    agreement: { type: 'boolean' },
    'report-only': { type: 'boolean' },
    calibrate: { type: 'boolean' },
    verbose: { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  },
});

const usd = (x: number) => `$${x.toFixed(x < 1 ? 3 : 2)}`;
const pad = (s: string, n: number) => (s.length >= n ? s : s + ' '.repeat(n - s.length));
const effortFor = (model: string) => (isReasoningModel(model) ? process.env.LLM_REASONING_EFFORT || 'low' : 'none');
const judgeEffortFor = (model: string) => (isReasoningModel(model) ? JUDGE_EFFORT : 'none');

function selectVideos(spec?: string): EvalVideo[] {
  if (!spec) return VIDEOS;
  const wanted = spec.split(',').map((s) => s.trim()).filter(Boolean);
  const picked = VIDEOS.filter((v) => wanted.some((w) => w === String(v.index) || w === v.id || v.tags.includes(w)));
  const unknown = wanted.filter((w) => !VIDEOS.some((v) => w === String(v.index) || w === v.id || v.tags.includes(w)));
  if (unknown.length) throw new Error(`unknown video(s): ${unknown.join(', ')} (use an index 1-${VIDEOS.length}, an id, or a tag)`);
  return picked;
}

const validationFile = cachePath('validation.json');
const loadValidation = () => readJson<ValidationRow[]>(validationFile) ?? [];
function saveValidation(rows: ValidationRow[]) {
  const merged = new Map(loadValidation().map((r) => [r.videoId, r]));
  for (const r of rows) merged.set(r.videoId, r);
  writeJson(validationFile, [...merged.values()].sort((a, b) => a.index - b.index));
}

function printValidation(rows: ValidationRow[]) {
  console.log('\n' + [pad('#', 3), pad('video', 44), pad('duration', 9), pad('listed', 8), pad('segments', 9), pad('wpm', 5), pad('lang', 6), pad('eng', 5), pad('path', 17), 'notes'].join(' '));
  for (const r of rows) {
    if (!r.ok) { console.log(`${pad(String(r.index), 3)} ${pad(clip(r.listedTitle, 43), 44)} FAILED: ${r.error}`); continue; }
    console.log([
      pad(String(r.index), 3), pad(clip(r.appTitle ?? r.listedTitle, 43), 44), pad(formatTime(r.durationSec!), 9), pad(formatTime(r.listedDurationSec), 8),
      pad(String(r.segments), 9), pad(r.wordsPerMinute!.toFixed(0), 5), pad(r.captionLanguage ?? '?', 6), pad(r.englishScore!.toFixed(2), 5),
      pad(r.source ?? '?', 17), r.notes.join('; ') || 'ok',
    ].join(' '));
  }
}

function lastMeta(): RunMeta | undefined {
  return readJson<RunMeta & { videos: string[] }>(cachePath('last-run.json'));
}

function pairsFor(videos: EvalVideo[], models: string[]): Pair[] {
  return models.flatMap((model) => videos.map((video) => ({ video, model, output: loadOutput(video.id, model), judge: loadJudgments(video.id, model) })));
}

/**
 * Rebuild RESULTS.md from cached results for these videos and models, which can
 * span several runs, and remember the set so --agreement rebuilds the same one.
 */
function rebuildReport(meta: RunMeta, videos: EvalVideo[], models: string[]): string {
  const qs = videos.flatMap((v) => cachedQuestions(v.id) ?? []);
  const updated = {
    ...meta, models, videos: videos.map((v) => v.id),
    questionsBy: [...new Set(qs.map((q) => q.generatedBy))], questionCostUsd: sum(qs.map((q) => q.step.costUsd)),
  };
  writeJson(cachePath('last-run.json'), updated);
  return writeReport(updated, videos, pairsFor(videos, models), loadValidation());
}

// ---------------------------------------------------------------------------
// Estimate
// ---------------------------------------------------------------------------

interface Estimate { questions: number; pipeline: Record<string, number>; judge: Record<string, number>; total: number }

function estimate(videos: EvalVideo[], models: string[], opts: { skipJudge: boolean; rejudge: boolean; regenQuestions: boolean }): Estimate {
  const est: Estimate = { questions: 0, pipeline: {}, judge: {}, total: 0 };
  for (const v of videos) {
    const d = cachedTranscript(v.id);
    const T = transcriptTokens(d ? formatSegments(d.transcript).length : undefined, d?.duration ?? v.approxDurationSec);
    const duration = d?.duration ?? v.approxDurationSec;
    const questions = cachedQuestions(v.id);
    if ((!questions || opts.regenQuestions) && !opts.rejudge) est.questions += costOfEstimate(JUDGE_MODEL, judgeEffortFor(JUDGE_MODEL), questionCalls(T));
    for (const m of models) {
      const out = loadOutput(v.id, m);
      const fresh = !opts.regenQuestions && out && questions && out.fingerprint === pipelineFingerprint(m, effortFor(m), questions.questions);
      est.pipeline[m] = (est.pipeline[m] ?? 0) + (opts.rejudge || fresh ? 0 : costOfEstimate(m, effortFor(m), pipelineCalls(T, duration)));
      if (opts.skipJudge) continue;
      const judged = out && fresh ? loadJudgments(v.id, m) : undefined;
      const judgeFresh = !opts.rejudge && judged && out && judged.fingerprint === judgeFingerprint(JUDGE_MODEL, JUDGE_EFFORT, out);
      est.judge[m] = (est.judge[m] ?? 0) + (judgeFresh ? 0 : costOfEstimate(JUDGE_MODEL, judgeEffortFor(JUDGE_MODEL), judgeCalls(T, duration)));
    }
  }
  est.total = est.questions + sum(Object.values(est.pipeline)) + sum(Object.values(est.judge));
  return est;
}

// ---------------------------------------------------------------------------
// Calibration: estimate vs. what cached runs actually used
// ---------------------------------------------------------------------------

function calibrate(videos: EvalVideo[], models: string[]) {
  console.log('\nEstimated vs. actual tokens (visible output excludes reasoning tokens)\n');
  console.log([pad('model', 15), pad('step', 20), pad('est in', 9), pad('act in', 9), pad('est out', 9), pad('act out', 9), pad('reasoning/out', 13)].join(' '));
  for (const m of models) {
    const acc = new Map<string, { estIn: number; actIn: number; estOut: number; actOut: number; reasoning: number }>();
    const add = (k: string, e: { input: number; output: number } | undefined, a: { inputTokens: number; outputTokens: number; reasoningTokens: number }[]) => {
      const x = acc.get(k) ?? { estIn: 0, actIn: 0, estOut: 0, actOut: 0, reasoning: 0 };
      x.estIn += e?.input ?? 0; x.estOut += e?.output ?? 0;
      x.actIn += sum(a.map((r) => r.inputTokens)); x.actOut += sum(a.map((r) => r.outputTokens - r.reasoningTokens)); x.reasoning += sum(a.map((r) => r.reasoningTokens));
      acc.set(k, x);
    };
    for (const v of videos) {
      const out = loadOutput(v.id, m);
      const d = cachedTranscript(v.id);
      if (!out || !d) continue;
      const T = transcriptTokens(formatSegments(d.transcript).length, d.duration);
      const est = pipelineCalls(T, d.duration);
      for (const e of est) add(e.what, e, stepRecords(out, e.what as never));
      const judged = loadJudgments(v.id, m);
      if (judged) for (const e of judgeCalls(T, d.duration)) add(e.what, e, judged.steps.filter((s) => s.step === e.what));
    }
    for (const [k, x] of acc) {
      console.log([pad(m, 15), pad(k, 20), pad(String(Math.round(x.estIn)), 9), pad(String(x.actIn), 9), pad(String(Math.round(x.estOut)), 9), pad(String(x.actOut), 9), pad(x.actOut ? (x.reasoning / x.actOut).toFixed(2) : '–', 13)].join(' '));
    }
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (args.help) {
    console.log(readFileSync(__filename, 'utf8').split('*/')[0].replace(/^\/\*\*\n/, '').replace(/^ \* ?/gm, ''));
    return;
  }
  const videos = selectVideos(args.videos);
  const models = (args.models ? args.models.split(',') : DEFAULT_MODELS).map((m) => m.trim()).filter(Boolean);
  for (const m of [...models, JUDGE_MODEL]) priceFor(m); // fail early on a model without a price
  if (models.includes(JUDGE_MODEL)) throw new Error(`The judge (${JUDGE_MODEL}) must be a different model from the ones compared. Set EVAL_JUDGE_MODEL.`);
  if (droppedOverrides.length) console.log(`Ignoring per-task overrides from .env for this run: ${droppedOverrides.join(', ')}`);

  if (args['export-lowest']) {
    // From cached judgments of the last report's videos and models: no API calls.
    const meta = lastMeta() as (RunMeta & { videos: string[] }) | undefined;
    if (!meta) throw new Error('No previous run found in .cache/last-run.json.');
    const lastVideos = VIDEOS.filter((v) => meta.videos.includes(v.id));
    const judged = meta.models.flatMap((m) => lastVideos.flatMap((v) => loadJudgments(v.id, m)?.judgments ?? []));
    const r = exportLowest(judged, lastVideos, Number(args['lowest-size']) || 10);
    console.log(`Wrote the ${r.count} lowest-scoring of ${judged.length} judgments for review: ${r.md} and ${r.csv}`);
    return;
  }

  if (args.agreement) {
    const a = scoreAgreement();
    for (const s of [a.random, a.lowest]) {
      if (!s) continue;
      console.log(`Rated ${s.rated} of ${s.exported} judgments in ${s.file}: same score ${s.exact}/${s.rated}, within one point ${s.within1}/${s.rated}, pass/fail agreement ${s.passAgree}/${s.rated}.`);
      if (s.changed.length) console.log(`  Re-judged since export (the current score is used): ${s.changed.join(', ')}`);
      if (s.missing.length) console.log(`  No current judgment found, left out: ${s.missing.join(', ')}`);
    }
    const meta = lastMeta();
    if (meta) {
      const lastVideos = VIDEOS.filter((v) => (meta as RunMeta & { videos: string[] }).videos.includes(v.id));
      console.log(`Updated ${rebuildReport(meta, lastVideos, meta.models)}`);
    }
    return;
  }

  if (args.validate) {
    console.log(`Validating ${videos.length} videos through fetchVideoDetails (free captions first, Scrape Creators fallback)...`);
    const rows: ValidationRow[] = [];
    for (const v of videos) {
      const row = await validateVideo(v, { refetch: args.refetch });
      rows.push(row);
      console.log(`  ${v.index}. ${row.ok ? 'ok' : 'FAILED'} ${v.title}`);
    }
    saveValidation(rows);
    printValidation(rows);
    const bad = rows.filter((r) => !r.ok || !r.usable);
    console.log(bad.length ? `\n${bad.length} video(s) need attention: ${bad.map((r) => r.index).join(', ')}` : '\nAll videos have usable English captions.');
    return;
  }

  if (args['report-only'] || args.calibrate) {
    if (args.calibrate) return calibrate(videos, models);
    const meta = lastMeta();
    if (!meta) throw new Error('No previous run found in .cache/last-run.json.');
    console.log(`Wrote ${rebuildReport(meta, videos, models)}`);
    return;
  }

  // Transcripts (cached; fetched the app's way if missing)
  const details = new Map<string, VideoDetails>();
  for (const v of videos) {
    try {
      details.set(v.id, await loadTranscript(v));
    } catch (e) {
      console.log(`  ${v.index}. ${v.title}: no transcript (${errText(e)}). Skipping it; run --validate for details.`);
    }
  }
  const runnable = videos.filter((v) => details.has(v.id));

  const budget = Number(args.budget);
  const est = estimate(runnable, models, { skipJudge: !!args['skip-judge'], rejudge: !!args.rejudge, regenQuestions: !!args['regen-questions'] });
  console.log(`\nEstimated cost of new calls (judge ${JUDGE_MODEL} at ${JUDGE_EFFORT}; models at reasoning effort ${process.env.LLM_REASONING_EFFORT || 'low'}):`);
  for (const m of models) console.log(`  ${pad(m, 16)} pipeline ${pad(usd(est.pipeline[m] ?? 0), 8)} judging ${usd(est.judge[m] ?? 0)}`);
  console.log(`  ${pad('chat questions', 16)} ${usd(est.questions)}`);
  console.log(`  total ${usd(est.total)} for ${runnable.length} videos (budget ${usd(budget)})`);
  if (args['dry-run']) return;
  if (est.total > budget) {
    console.log(`\nThe estimate is above the budget. Nothing was run. Pass --budget ${Math.ceil(est.total * 1.25)} to go ahead.`);
    process.exitCode = 1;
    return;
  }

  const spend: Spend = { budgetUsd: budget, spentUsd: 0, newCalls: 0, replayedCalls: 0 };
  let offline = false;
  installCachingFetch({ spend, offline: () => offline });
  captureAppLogs(!!args.verbose);
  const concurrency = Math.max(1, Number(args.concurrency) || 3);
  const startedAt = new Date().toISOString();

  // Chat questions: generated once per video by the judge, shared by every model
  const questions = new Map<string, Awaited<ReturnType<typeof loadQuestions>>>();
  await mapLimit(runnable, concurrency, async (v) => {
    try {
      questions.set(v.id, await loadQuestions(v, details.get(v.id)!, JUDGE_MODEL, { regenerate: !!args['regen-questions'] }));
    } catch (e) {
      console.log(`  ${v.index}. chat questions failed: ${errText(e)}`);
    }
  });

  // Pipeline: one model at a time (lib/llm.ts reads LLM_MODEL on every call), videos in parallel
  const outputs = new Map<string, PipelineResult>();
  const key = (videoId: string, model: string) => `${videoId}|${model}`;
  for (const model of models) {
    process.env.LLM_MODEL = model;
    offline = !!args.rejudge;
    await mapLimit(runnable, concurrency, async (v) => {
      const qs = questions.get(v.id)?.questions ?? [];
      if (args.rejudge) {
        const cached = loadOutput(v.id, model);
        if (cached) outputs.set(key(v.id, model), cached);
        else console.log(`  [${model}] ${v.index}. no cached output to rejudge`);
        return;
      }
      const t0 = Date.now();
      const before = { n: spend.newCalls, usd: spend.spentUsd };
      const out = await runPipeline(v, details.get(v.id)!, model, effortFor(model), qs);
      outputs.set(key(v.id, model), out);
      const failed = allSteps(out).filter((r) => !r.ok);
      console.log(`  [${model}] ${v.index}. ${clip(v.title, 40)}: ${((Date.now() - t0) / 1000).toFixed(0)} s, ${failed.length ? `${failed.length} step(s) failed` : 'all steps ok'}, ${spend.newCalls - before.n} new calls (~${usd(spend.spentUsd - before.usd)} incl. other videos in flight)`);
    });
  }
  offline = false;

  // Judge
  const judgments = new Map<string, JudgeResult>();
  if (!args['skip-judge']) {
    const jobs = models.flatMap((model) => runnable.map((v) => ({ v, model, out: outputs.get(key(v.id, model)) })));
    await mapLimit(jobs, concurrency, async ({ v, model, out }) => {
      if (!out) return;
      const cached = loadJudgments(v.id, model);
      if (!args.rejudge && cached && cached.fingerprint === judgeFingerprint(JUDGE_MODEL, JUDGE_EFFORT, out)) {
        judgments.set(key(v.id, model), cached);
        return;
      }
      const j = await judgeOutput(v, details.get(v.id)!, out, questions.get(v.id)?.questions ?? [], JUDGE_MODEL, JUDGE_EFFORT);
      judgments.set(key(v.id, model), j);
      console.log(`  [judge] ${model} ${v.index}. ${j.judgments.length} judgments${j.errors.length ? `, ${j.errors.length} errors` : ''}`);
    });
  }

  const meta: RunMeta & { videos: string[] } = {
    startedAt,
    models,
    effort: process.env.LLM_REASONING_EFFORT || 'low',
    judgeModel: JUDGE_MODEL,
    judgeEffort: JUDGE_EFFORT,
    questionsBy: [...new Set([...questions.values()].map((q) => q.generatedBy))],
    questionCostUsd: sum([...questions.values()].map((q) => q.step.costUsd)),
    spentThisRunUsd: spend.spentUsd,
    stopped: spend.stopped,
    videos: runnable.map((v) => v.id),
  };
  writeJson(cachePath('last-run.json'), meta);
  const pairs: Pair[] = models.flatMap((model) => runnable.map((video) => ({
    video, model, output: outputs.get(key(video.id, model)), judge: judgments.get(key(video.id, model)) ?? loadJudgments(video.id, model),
  })));
  const file = writeReport(meta, runnable, pairs, loadValidation());

  if (args['export-review']) {
    const r = exportReview(pairs.flatMap((p) => p.judge?.judgments ?? []), runnable, Number(args['review-size']) || 20);
    console.log(`Wrote ${r.count} judgments for review: ${r.md} and ${r.csv}`);
  }

  console.log(`\nSpent ${usd(spend.spentUsd)} on ${spend.newCalls} new calls; ${spend.replayedCalls} calls replayed from the cache.`);
  if (spend.stopped) console.log(`Stopped early: ${spend.stopped}.`);
  console.log(`Wrote ${file}`);
}

main()
  .catch((e) => {
    console.error('eval failed:', errText(e, 600));
    process.exitCode = 2;
  })
  .finally(() => awaitAllCallbacks().catch(() => undefined)); // flush LangSmith traces
