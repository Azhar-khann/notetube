/**
 * Aggregate cached results into apps/api/evals/RESULTS.md (committed) and a raw
 * JSON dump in .cache/runs/ (not committed). RESULTS.md contains only
 * aggregates, scores, short judge reasons and metadata: no transcripts.
 */
import { execSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { DEFAULT_MODEL, defaultModelFor, type LLMTask } from '../lib/llm';
import type { StepRecord } from './context';
import type { Coverage } from './checks';
import { isBotCheck, isVideoUrl, TOUCH_TOLERANCE_SEC } from './checks';
import { CATEGORIES, QUIZ_JUDGE_LIMIT, type Category, type JudgeResult, type Judgment, type VideoClaimFlag } from './judge/run';
import type { PipelineResult } from './pipeline';
import { PRICES, PRICES_CHECKED } from './pricing';
import { savedAgreement, type SampleAgreement } from './review';
import type { ValidationRow } from './transcripts';
import { cachePath, clip, formatTime, mean, percentile, sum, VIDEOS, writeJson, type EvalVideo } from './util';

export interface RunMeta {
  startedAt: string;
  models: string[];
  effort: string; // reasoning effort for the models under test
  judgeModel: string;
  judgeEffort: string;
  questionsBy: string[];
  questionCostUsd: number;
  spentThisRunUsd: number;
  stopped?: string;
}

export interface Pair { video: EvalVideo; model: string; output?: PipelineResult; judge?: JudgeResult }

export const RESULTS_FILE = join(__dirname, 'RESULTS.md');
/** Hand-written notes on what the evals found, copied into RESULTS.md so they survive regenerating it. */
const FINDINGS_FILE = join(__dirname, 'findings.md');

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const usd = (x: number) => (!Number.isFinite(x) ? '–' : x === 0 ? '$0' : x < 0.01 ? `$${x.toFixed(4)}` : x < 1 ? `$${x.toFixed(3)}` : `$${x.toFixed(2)}`);
const secs = (ms: number) => (!Number.isFinite(ms) ? '–' : ms < 60_000 ? `${(ms / 1000).toFixed(1)} s` : `${(ms / 60_000).toFixed(1)} min`);
const pct = (n: number, d: number) => (d === 0 ? '–' : `${Math.round((100 * n) / d)}%`);
const frac = (n: number, d: number) => (d === 0 ? '–' : `${n}/${d} (${pct(n, d)})`);
const num = (x: number, digits = 1) => (Number.isFinite(x) ? x.toFixed(digits) : '–');
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function table(head: string[], rows: string[][]): string {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
}

const shortTitle = (v: EvalVideo) => `${v.index}. ${clip(v.title, 38)}`;

// ---------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------

const PIPELINE_STEPS = [
  'breakdown', 'simplifiedChapters', 'description', 'titleOverview', 'topicEnhancement',
  'keyTakeaways', 'mindMap', 'quiz', 'readings', 'topicRouting', 'chat',
] as const;
type PipelineStep = (typeof PIPELINE_STEPS)[number];

const STEP_LABEL: Record<PipelineStep, string> = {
  breakdown: 'Breakdown (generateVideoBreakdown)',
  simplifiedChapters: 'Simplified chapters',
  description: 'Video description',
  titleOverview: 'Title and overview',
  topicEnhancement: 'Topic enhancement (per topic)',
  keyTakeaways: 'Key takeaways',
  mindMap: 'Mind map',
  quiz: 'Quiz questions (per topic)',
  readings: 'Readings, first topic (web search)',
  topicRouting: 'Chat topic routing (per question)',
  chat: 'Chat answer (per question)',
};

/** The one LLM task each step calls, used to price the app's default model per task. */
const STEP_TASK: Record<PipelineStep, LLMTask> = {
  breakdown: 'videoBreakdown', simplifiedChapters: 'simplifiedChapters', description: 'videoDescription',
  titleOverview: 'titleAndOverview', topicEnhancement: 'topicEnhancement', keyTakeaways: 'keyTakeaways',
  mindMap: 'mindMap', quiz: 'quizQuestions', readings: 'readings', topicRouting: 'topicRouting', chat: 'chat',
};

export function stepRecords(out: PipelineResult, step: PipelineStep): StepRecord[] {
  const s = out.steps;
  switch (step) {
    case 'topicEnhancement': return s.topicEnhancement ?? [];
    case 'quiz': return s.quiz ?? [];
    case 'topicRouting': return (s.chat ?? []).map((t) => t.routing);
    case 'chat': return (s.chat ?? []).map((t) => t.answer);
    default: { const r = s[step]; return r ? [r as StepRecord] : []; }
  }
}

export const allSteps = (out: PipelineResult) => PIPELINE_STEPS.flatMap((st) => stepRecords(out, st));
const pipelineCost = (out: PipelineResult) => sum(allSteps(out).map((r) => r.costUsd));
/** What a user waits for when adding a video: breakdown, then simplified chapters, then the description. */
const processingMs = (out: PipelineResult) =>
  sum([out.steps.breakdown, out.steps.simplifiedChapters, out.steps.description].map((r) => r?.latencyMs ?? 0));
/** Per-topic features run in parallel in the app, so their latency is the slowest topic. */
const parallelMs = (records: StepRecord[]) => (records.length ? Math.max(...records.map((r) => r.latencyMs)) : NaN);

interface ModelSummary {
  model: string;
  pairs: Pair[];
  outputs: PipelineResult[];
  judgments: Judgment[];
  videoClaimFlags: VideoClaimFlag[];
  quizGenerated: number;
  quizJudged: number;
  judgeErrors: number;
  judgeCostUsd: number;
  videoHours: number;
}

function summarise(model: string, pairs: Pair[]): ModelSummary {
  const mine = pairs.filter((p) => p.model === model);
  const outputs = mine.flatMap((p) => (p.output ? [p.output] : []));
  return {
    model,
    pairs: mine,
    outputs,
    judgments: mine.flatMap((p) => p.judge?.judgments ?? []),
    videoClaimFlags: mine.flatMap((p) => p.judge?.videoClaimFlags ?? []),
    quizGenerated: sum(mine.map((p) => p.judge?.quizQuestions?.generated ?? 0)),
    quizJudged: sum(mine.map((p) => p.judge?.quizQuestions?.judged ?? 0)),
    judgeErrors: sum(mine.map((p) => p.judge?.errors.length ?? 0)),
    judgeCostUsd: sum(mine.flatMap((p) => p.judge?.steps.map((s) => s.costUsd) ?? [])),
    videoHours: sum(outputs.map((o) => o.durationSec)) / 3600,
  };
}

function scoreStats(js: Judgment[]) {
  const scores = js.map((j) => j.score);
  return { n: scores.length, mean: mean(scores), good: scores.filter((s) => s >= 4).length };
}

const CRITERIA: { category: Category; criterion: string; label: string }[] = [
  { category: 'breakdown', criterion: 'faithfulness', label: 'Breakdown: faithful to the transcript' },
  { category: 'breakdown', criterion: 'coverage', label: 'Breakdown: covers the main points' },
  { category: 'chapters', criterion: 'match', label: 'Chapters: title and summary match the time range' },
  { category: 'quiz', criterion: 'answer_correct', label: 'Quiz: marked answer is correct' },
  { category: 'quiz', criterion: 'answerable', label: 'Quiz: answerable from the video' },
  { category: 'chat', criterion: 'grounded', label: 'Chat: grounded in the video' },
  { category: 'chat', criterion: 'answers_question', label: 'Chat: answers the question' },
  { category: 'readings', criterion: 'relevance', label: 'Readings: relevant to the topic' },
  { category: 'readings', criterion: 'source_quality', label: 'Readings: source quality' },
];

interface CoverageAgg { ok: number; n: number; zero: number; end: number; withGaps: number; gapSec: number; maxGap: number; withOverlaps: number; overlapSec: number; maxOverlap: number; chapters: number[]; lengths: number[] }

function coverageAgg(covs: (Coverage | undefined)[]): CoverageAgg {
  const cs = covs.filter((c): c is Coverage => !!c);
  return {
    ok: cs.filter((c) => c.ok).length,
    n: cs.length,
    zero: cs.filter((c) => c.startsAtZero).length,
    end: cs.filter((c) => c.endOk).length,
    withGaps: cs.filter((c) => c.gaps.count > 0).length,
    gapSec: sum(cs.map((c) => c.gaps.totalSec)),
    maxGap: Math.max(0, ...cs.map((c) => c.gaps.maxSec)),
    withOverlaps: cs.filter((c) => c.overlaps.count > 0).length,
    overlapSec: sum(cs.map((c) => c.overlaps.totalSec)),
    maxOverlap: Math.max(0, ...cs.map((c) => c.overlaps.maxSec)),
    chapters: cs.map((c) => c.count),
    lengths: cs.map((c) => c.meanLengthSec),
  };
}

/** Headline numbers, used for the comparison table. */
function headline(m: ModelSummary) {
  const outs = m.outputs;
  const steps = outs.flatMap(allSteps);
  const bdCov = coverageAgg(outs.map((o) => o.checks.breakdownCoverage));
  const smCov = coverageAgg(outs.map((o) => o.checks.simplifiedCoverage));
  const quiz = outs.map((o) => o.checks.quiz).filter((q) => !!q);
  const urls = outs.flatMap((o) => o.checks.readingUrls ?? []);
  const routing = outs.flatMap((o) => o.checks.routing ?? []);
  const chat = outs.flatMap((o) => o.steps.chat ?? []);
  const cost = sum(outs.map(pipelineCost));
  return {
    videos: outs.length,
    allOk: outs.filter((o) => allSteps(o).every((r) => r.ok) && o.steps.chat !== undefined).length,
    stepRuns: steps.length,
    stepOk: steps.filter((r) => r.ok).length,
    retried: steps.filter((r) => r.retries > 0).length,
    bdCov,
    smCov,
    quizQuestions: sum(quiz.map((q) => q!.questions)),
    quizIssues: sum(quiz.map((q) => q!.withIssues)),
    urls: urls.length,
    urls200: urls.filter((u) => u.ok).length,
    urlsBlocked: urls.filter((u) => u.blocked).length,
    urlsBotCheck: urls.filter((u) => u.ok && isBotCheck(u)).length,
    urlsVideo: urls.filter((u) => isVideoUrl(u.url)).length,
    routingHits: routing.filter((r) => r.hit).length,
    routingN: routing.length,
    routingCoverage: mean(routing.map((r) => r.coverage)),
    routingPrecision: mean(routing.map((r) => r.precision)),
    cost,
    costPerVideo: outs.length ? cost / outs.length : NaN,
    costPerHour: m.videoHours > 0 ? cost / m.videoHours : NaN,
    processingMs: mean(outs.map(processingMs)),
    processingPerHourMs: m.videoHours > 0 ? sum(outs.map(processingMs)) / m.videoHours : NaN,
    ttftMs: mean(chat.flatMap((t) => (t.answer.ttftMs !== undefined ? [t.answer.ttftMs] : []))),
    chatMs: mean(chat.map((t) => t.routing.latencyMs + t.answer.latencyMs)),
    judged: Object.fromEntries(CRITERIA.map((c) => [`${c.category}/${c.criterion}`, scoreStats(m.judgments.filter((j) => j.category === c.category && j.criterion === c.criterion))])),
  };
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function validationSection(rows: ValidationRow[], videos: EvalVideo[]): string {
  const byId = new Map(rows.map((r) => [r.videoId, r]));
  return table(
    ['#', 'Video', 'Channel', 'Duration (listed)', 'Segments', 'Words/min', 'Captions', 'Path', 'Notes'],
    videos.map((v) => {
      const r = byId.get(v.id);
      if (!r) return [String(v.index), v.title, v.channel, `– (${formatTime(v.approxDurationSec)})`, '–', '–', '–', '–', 'not validated'];
      if (!r.ok) return [String(v.index), v.title, v.channel, `– (${formatTime(v.approxDurationSec)})`, '–', '–', '–', '–', `FAILED: ${clip(r.error ?? '', 120)}`];
      return [
        String(v.index), v.title, r.appChannel ?? v.channel,
        `${formatTime(r.durationSec!)} (${formatTime(v.approxDurationSec)})`,
        String(r.segments), num(r.wordsPerMinute!, 0),
        `${r.captionLanguage ?? '?'} (English score ${num(r.englishScore!, 2)})`,
        r.source ?? '?',
        r.notes.length ? r.notes.join('; ') : 'ok',
      ];
    })
  );
}

function modelSection(m: ModelSummary): string {
  const outs = m.outputs;
  const h = headline(m);
  const stepRows = PIPELINE_STEPS.map((st) => {
    const rs = outs.flatMap((o) => stepRecords(o, st));
    const lat = rs.map((r) => r.latencyMs);
    return [
      STEP_LABEL[st], String(rs.length), pct(rs.filter((r) => r.ok).length, rs.length),
      String(rs.filter((r) => r.retries > 0).length), String(sum(rs.map((r) => r.failedAttempts ?? 0))),
      secs(mean(lat)), rs.length >= 5 ? secs(percentile(lat, 95)) : '–',
      usd(sum(rs.map((r) => r.costUsd))), usd(rs.length ? sum(rs.map((r) => r.costUsd)) / outs.length : NaN),
    ];
  });
  const cov = (label: string, c: CoverageAgg) => [
    label, frac(c.ok, c.n), frac(c.zero, c.n), frac(c.end, c.n),
    `${c.withGaps} videos, ${num(c.gapSec, 0)} s total, max ${num(c.maxGap, 0)} s`,
    `${c.withOverlaps} videos, ${num(c.overlapSec, 0)} s total, max ${num(c.maxOverlap, 0)} s`,
    num(mean(c.chapters)), secs(mean(c.lengths) * 1000),
  ];
  const judgeRows = CRITERIA.map((c) => {
    const s = h.judged[`${c.category}/${c.criterion}`];
    return [c.label, String(s.n), num(s.mean, 2), pct(s.good, s.n)];
  });
  return `### ${m.model}

${outs.length} videos, ${num(m.videoHours, 2)} hours of video.

**Steps** (latency is per call as first measured, including attempts that timed out or failed before the SDK retried; cost is what the calls cost when made)

${table(['Step', 'Runs', 'Succeeded', 'Needed corrective retry', 'Timeouts / HTTP errors retried', 'Mean latency', 'p95 latency', 'Total cost', 'Cost per video'], stepRows)}

**Chapter coverage** (boundaries within ${TOUCH_TOLERANCE_SEC} s count as touching; the last chapter may end within max(5 s, 1% of the video))

${table(['Chapters', 'Coverage OK', 'Starts at 0', 'Ends at video end', 'Gaps', 'Overlaps', 'Chapters per video', 'Mean chapter length'], [cov('Breakdown', h.bdCov), cov('Simplified', h.smCov)])}

**Other automatic checks**

${table(['Check', 'Result'], [
  ['Quiz questions with 4 distinct choices and a valid answer index', frac(h.quizQuestions - h.quizIssues, h.quizQuestions)],
  ['Reading links returning HTTP 200 (redirects followed)', `${frac(h.urls200, h.urls)} (${h.urlsBotCheck} of them a bot-check page); ${h.urlsBlocked} more refused automated clients (401/403/429)`],
  ['Reading links to video pages (the readings prompt forbids videos)', String(h.urlsVideo)],
  ['Chat routing: selected topics cover at least half of the answer span', `${frac(h.routingHits, h.routingN)}; mean share of the span covered ${num(h.routingCoverage, 2)}, precision of selected topics ${num(h.routingPrecision, 2)}`],
  ['Video description at most 150 characters (the prompt asks for it)', frac(outs.filter((o) => (o.checks.descriptionChars ?? Infinity) <= 150).length, outs.filter((o) => o.checks.descriptionChars !== undefined).length)],
  ['Topics where enhancement returned fewer subtopics than chapters', String(sum(outs.map((o) => o.checks.subtopicMismatches ?? 0)))],
  ['Breakdown chapters with no transcript in their time range', String(sum(outs.map((o) => o.checks.chaptersWithoutTranscript ?? 0)))],
])}

**Judge scores** (1-5; judge errors: ${m.judgeErrors}). Quiz: ${m.quizJudged} of ${m.quizGenerated} generated questions judged (at most ${QUIZ_JUDGE_LIMIT} per video, a seeded sample).

${table(['Criterion', 'Judged', 'Mean', 'Scored 4 or 5'], judgeRows)}

Quiz questions where the judge flagged the video's own claim as wrong or misleading (the score still follows the transcript): ${frac(m.videoClaimFlags.length, m.quizJudged)}.

**Cost and speed**: pipeline ${usd(h.cost)} in total, ${usd(h.costPerVideo)} per video, ${usd(h.costPerHour)} per hour of video. Processing a new video (breakdown, chapters, description) took ${secs(h.processingMs)} on average (${secs(h.processingPerHourMs)} per hour of video). Chat: first token after ${secs(h.ttftMs)}, full answer including routing after ${secs(h.chatMs)}. Judging this model's outputs cost ${usd(m.judgeCostUsd)}.
`;
}

function comparisonSection(ms: ModelSummary[]): string {
  const hs = ms.map(headline);
  const row = (label: string, f: (h: ReturnType<typeof headline>) => string) => [label, ...hs.map(f)];
  const judged = CRITERIA.map((c) =>
    row(c.label, (h) => { const s = h.judged[`${c.category}/${c.criterion}`]; return s.n ? `${num(s.mean, 2)} (${pct(s.good, s.n)} ≥ 4)` : '–'; })
  );
  return table(['', ...ms.map((m) => m.model)], [
    row('Videos with every step succeeding', (h) => frac(h.allOk, h.videos)),
    row('Step runs that succeeded', (h) => frac(h.stepOk, h.stepRuns)),
    row('Step runs that needed the corrective retry', (h) => frac(h.retried, h.stepRuns)),
    row('Breakdown chapter coverage OK', (h) => frac(h.bdCov.ok, h.bdCov.n)),
    row('Breakdown gaps / overlaps (total seconds)', (h) => `${num(h.bdCov.gapSec, 0)} s / ${num(h.bdCov.overlapSec, 0)} s`),
    row('Simplified chapter coverage OK', (h) => frac(h.smCov.ok, h.smCov.n)),
    row('Simplified gaps / overlaps (total seconds)', (h) => `${num(h.smCov.gapSec, 0)} s / ${num(h.smCov.overlapSec, 0)} s`),
    row('Breakdown chapters per video / mean length', (h) => `${num(mean(h.bdCov.chapters))} / ${secs(mean(h.bdCov.lengths) * 1000)}`),
    row('Quiz structure OK', (h) => frac(h.quizQuestions - h.quizIssues, h.quizQuestions)),
    row('Reading links HTTP 200', (h) => frac(h.urls200, h.urls)),
    row('Chat routing found the answer (≥ half the span)', (h) => frac(h.routingHits, h.routingN)),
    ...judged,
    [`Quiz questions flagged: the video's own claim is wrong or misleading`, ...ms.map((m) => frac(m.videoClaimFlags.length, m.quizJudged))],
    row('Pipeline cost per video', (h) => usd(h.costPerVideo)),
    row('Pipeline cost per hour of video', (h) => usd(h.costPerHour)),
    row('Processing latency per video (mean)', (h) => secs(h.processingMs)),
    row('Chat time to first token (mean)', (h) => secs(h.ttftMs)),
  ]);
}

/**
 * What the app's default setup (DEFAULT_TASK_MODELS in lib/llm.ts) costs: each
 * step's measured cost on the model the app uses for it, added up per video.
 * Empty when this run didn't evaluate every model the defaults use.
 */
function defaultSetupLine(ms: ModelSummary[], videos: EvalVideo[]): string {
  const byModel = new Map(ms.map((m) => [m.model, m]));
  const modelOf = (st: PipelineStep) => defaultModelFor(STEP_TASK[st]);
  if (!PIPELINE_STEPS.every((st) => byModel.has(modelOf(st)))) return '';
  const perVideo = videos.flatMap((v) => {
    const outs = PIPELINE_STEPS.map((st) => byModel.get(modelOf(st))!.pairs.find((p) => p.video.id === v.id)?.output);
    if (outs.some((o) => !o)) return [];
    return [{ hours: outs[0]!.durationSec / 3600, cost: sum(PIPELINE_STEPS.map((st, i) => sum(stepRecords(outs[i]!, st).map((r) => r.costUsd)))) }];
  });
  if (!perVideo.length) return '';
  const others = [...new Set(PIPELINE_STEPS.filter((st) => modelOf(st) !== DEFAULT_MODEL).map(modelOf))];
  const setup = [
    ...others.map((m) => `\`${m}\` for ${PIPELINE_STEPS.filter((st) => modelOf(st) === m).map((st) => `\`${STEP_TASK[st]}\``).join(' and ')}`),
    `\`${DEFAULT_MODEL}\` for every other task`,
  ].join(', ');
  const cost = sum(perVideo.map((x) => x.cost));
  return `**The app's default setup** (${setup}; \`DEFAULT_TASK_MODELS\` in \`lib/llm.ts\`) costs ${usd(cost / perVideo.length)} per video and ${usd(cost / sum(perVideo.map((x) => x.hours)))} per hour of video. That adds up each step's measured cost on the model the app uses for it, over ${perVideo.length} videos. The later steps were measured on their own model's breakdown, so it's an estimate.`;
}

function perVideoSection(videos: EvalVideo[], ms: ModelSummary[]): string {
  const rows = videos.map((v) => {
    const cells = ms.flatMap((m) => {
      const p = m.pairs.find((x) => x.video.id === v.id);
      const o = p?.output;
      if (!o) return ['–', '–', '–', '–'];
      const scores = p?.judge?.judgments.map((j) => j.score) ?? [];
      const failed = allSteps(o).filter((r) => !r.ok).length;
      return [usd(pipelineCost(o)), secs(processingMs(o)), o.checks.breakdownCoverage?.ok ? 'ok' : 'issues', `${num(mean(scores), 2)}${failed ? `, ${failed} failed` : ''}`];
    });
    const duration = ms.map((m) => m.pairs.find((x) => x.video.id === v.id)?.output?.durationSec).find((d) => d !== undefined);
    return [shortTitle(v), duration ? formatTime(duration) : '–', ...cells];
  });
  return table(['Video', 'Length', ...ms.flatMap((m) => [`${m.model} cost`, 'processing', 'chapters', 'mean score'])], rows);
}

/**
 * Judge results arrive in whatever order the judge calls finish, so rows built
 * from them are sorted by video, then item and criterion, for a report that only
 * changes when the results do.
 */
const videoOrder = new Map(VIDEOS.map((v) => [v.id, v.index]));
const byVideoAndItem = (a: { videoId: string; item: string; criterion?: string }, b: { videoId: string; item: string; criterion?: string }) =>
  (videoOrder.get(a.videoId) ?? 0) - (videoOrder.get(b.videoId) ?? 0) ||
  a.item.localeCompare(b.item, 'en', { numeric: true }) ||
  (a.criterion ?? '').localeCompare(b.criterion ?? '');

function worstSection(ms: ModelSummary[], videos: EvalVideo[]): string {
  const title = new Map(videos.map((v) => [v.id, shortTitle(v)]));
  const all = ms.flatMap((m) => [...m.judgments].sort(byVideoAndItem)); // models in run order, then video order for ties
  return CATEGORIES.map((cat) => {
    const worst = all.filter((j) => j.category === cat).sort((a, b) => a.score - b.score).slice(0, 3);
    if (!worst.length) return `**${cat}**: nothing judged.`;
    return `**${cat}**\n\n${table(['Score', 'Model', 'Video', 'Item', 'Criterion', 'Judge reason'],
      worst.map((j) => [String(j.score), j.model, title.get(j.videoId) ?? j.videoId, j.item, j.criterion, clip(j.reason, 160)]))}`;
  }).join('\n\n');
}

function videoClaimSection(ms: ModelSummary[], videos: EvalVideo[]): string {
  const title = new Map(videos.map((v) => [v.id, shortTitle(v)]));
  const flags = ms.flatMap((m) => [...m.videoClaimFlags].sort(byVideoAndItem));
  if (!flags.length) return 'None: the quiz judge found no wrong or misleading claims in the videos behind the judged questions.';
  return `The quiz judge scores against the transcript, so a quiz answer that repeats a video's mistake can still score well. It also flags those cases separately: ${flags.length} judged question(s).

${table(['Video', 'Model', 'Question', 'Judge reason'], flags.map((f) => [title.get(f.videoId) ?? f.videoId, f.model, f.item, clip(f.reason, 160)]))}`;
}

function failuresSection(pairs: Pair[], videos: EvalVideo[]): string {
  const title = new Map(videos.map((v) => [v.id, shortTitle(v)]));
  const rows: string[][] = [];
  for (const p of pairs) {
    if (!p.output) { rows.push([title.get(p.video.id)!, p.model, 'pipeline', 'no output (not run, or stopped)']); continue; }
    for (const st of PIPELINE_STEPS) {
      for (const r of stepRecords(p.output, st)) {
        if (!r.ok) rows.push([title.get(p.video.id)!, p.model, r.item !== undefined ? `${st} #${Number(r.item) + 1}` : st, clip(r.error ?? '', 160)]);
      }
    }
    for (const e of p.judge?.errors ?? []) rows.push([title.get(p.video.id)!, p.model, `judge ${e.category} (${e.item})`, clip(e.error, 160)]);
  }
  return rows.length ? table(['Video', 'Model', 'Step', 'Error'], rows) : 'None.';
}

function sampleAgreement(a: SampleAgreement, what: string): string {
  const onlyHigh = Object.keys(a.judgeScores).every((s) => Number(s) >= 4);
  return `**${what}**: ${a.rated} judgments scored by hand. Same score: ${pct(a.exact, a.rated)}. Within one point: ${pct(a.within1, a.rated)}. Agree on pass/fail (4-5 vs 1-3): ${pct(a.passAgree, a.rated)}.${onlyHigh ? ` The judge scored every judgment in this sample 4 or 5, so it shows how far a person agrees with the judge's high scores, not its low ones.` : ''}${a.changed.length ? ` ${a.changed.length} were re-judged after they were exported, and the judge's current score is used.` : ''}

${table(['Category', 'Rated', 'Same score', 'Within one point'], Object.entries(a.byCategory).map(([c, s]) => [c, String(s.rated), pct(s.exact, s.rated), pct(s.within1, s.rated)]))}`;
}

function agreementSection(): string {
  const a = savedAgreement();
  if (!a?.random?.rated) return 'Not measured yet. `pnpm eval --export-review` writes 20 judgments with their evidence for a person to score; `pnpm eval --agreement` then reports how often the judge agrees.';
  const lowest = a.lowest?.rated
    ? sampleAgreement(a.lowest, `The ${a.lowest.exported} lowest judge scores`)
    : a.lowest
      ? `A second sample, the ${a.lowest.exported} lowest judge scores (\`pnpm eval --export-lowest\`), still has to be scored by hand.`
      : 'A sample of the lowest judge scores is still to come (`pnpm eval --export-lowest`).';
  return `${sampleAgreement(a.random, `A random sample of ${a.random.exported}, spread across categories`)}\n\n${lowest}`;
}

function gitCommit(): string {
  try {
    const sha = execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    // RESULTS.md and findings.md are the report's own content, not code it ran, so they don't count as uncommitted changes.
    const changed = execSync('git status --porcelain', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n')
      .filter((l) => l.trim() && !l.endsWith('evals/RESULTS.md') && !l.endsWith('evals/findings.md'));
    const dirty = changed.length ? ' with uncommitted changes' : '';
    return `${sha}${dirty}`;
  } catch {
    return 'unknown';
  }
}

export function writeReport(meta: RunMeta, videos: EvalVideo[], pairs: Pair[], validation: ValidationRow[]): string {
  const ms = meta.models.map((m) => summarise(m, pairs));
  const durations = videos.map((v) => validation.find((r) => r.videoId === v.id)?.durationSec ?? v.approxDurationSec);
  const hours = sum(durations) / 3600;
  const judgeTotal = sum(ms.map((m) => m.judgeCostUsd)) + meta.questionCostUsd;
  const pipelineSteps = pairs.flatMap((p) => (p.output ? allSteps(p.output) : []));
  const transportRetries = sum(pipelineSteps.map((r) => r.failedAttempts ?? 0));
  const setupLine = defaultSetupLine(ms, videos);
  const findings = existsSync(FINDINGS_FILE) ? readFileSync(FINDINGS_FILE, 'utf8').trim() : '';
  const priceRows = [...meta.models, meta.judgeModel].map((m) => {
    const p = PRICES[m];
    return [m, `$${p.input.toFixed(2)}`, `$${p.cachedInput.toFixed(3)}`, `$${p.output.toFixed(2)}`, p.longContext ? `$${p.longContext.input.toFixed(2)} / $${p.longContext.output.toFixed(2)} above ${p.longContext.aboveInputTokens / 1000}K input` : '–'];
  });
  const md = `# Notetube eval results

Generated by \`pnpm eval\` on ${meta.startedAt.slice(0, 10)} from commit ${gitCommit()}. Raw outputs, transcripts and judge evidence stay in \`apps/api/evals/.cache/\` (gitignored), since they're derived from the creators' videos.

## Setup

- **Videos**: ${videos.length} public YouTube videos, ${num(hours, 1)} hours in total, from ${formatTime(Math.min(...durations))} to ${formatTime(Math.max(...durations))} long (see [videos.json](videos.json)).
- **Models compared**: ${meta.models.map((m) => `\`${m}\``).join(' and ')}, reasoning effort \`${meta.effort}\` (the app default).
- **Judge**: \`${meta.judgeModel}\` at reasoning effort \`${meta.judgeEffort}\`, a different and stronger model. It scores 1-5 with a one-line reason, using the relevant transcript excerpt as evidence. Chat questions (3 per video) were written once by ${meta.questionsBy.length ? meta.questionsBy.map((m) => `\`${m}\``).join(', ') : 'the judge'} and asked to every model.
- **Pipeline**: the app's own functions, called directly (no HTTP, no database): breakdown, simplified chapters, description, title and overview, topic enhancement and quiz questions for every topic, key takeaways, mind map, readings for the first topic (web search is billed per call), and 3 chat questions through topic routing and the streamed answer.
- **Cost**: computed from reported token usage with OpenAI's prices (${PRICES_CHECKED}), including cached input and $10 per 1,000 web-search calls. Judging cost ${usd(judgeTotal)} in total (${usd(meta.questionCostUsd)} of it for the chat questions).

${table(['Model', 'Input / 1M', 'Cached input / 1M', 'Output / 1M', 'Long context'], priceRows)}

## Comparison

${comparisonSection(ms)}
${setupLine ? `\n${setupLine}\n` : ''}
${findings ? `${findings}\n\n` : ''}## Per model

${ms.map(modelSection).join('\n')}

## Per video

${perVideoSection(videos, ms)}

## Lowest-scoring items

The three lowest judge scores in each category, across both models.

${worstSection(ms, videos)}

## Video claims flagged by the quiz judge

${videoClaimSection(ms, videos)}

## Failures

${failuresSection(pairs, videos)}

## Judge vs. human

${agreementSection()}

## Video set

All ${VIDEOS.length} videos${videos.length < VIDEOS.length ? ` (this run used ${videos.length} of them)` : ''}. How each transcript was fetched: the app's normal path tries the free YouTube captions first and falls back to Scrape Creators. Duration is where the captions end, which is what the app tells the models; the listed length is in brackets.

${validationSection(validation, VIDEOS)}

## Limitations

- One run per video and model. Reasoning models aren't deterministic, so small differences between models can be noise.
- The judge, \`${meta.judgeModel}\`, is in the same model family as the models it grades and may share their blind spots or favour their style. The hand-checked sample above is how we measure that.
- Chapter and quiz evidence is the transcript of the item's own time range. A claim that is true elsewhere in the video can still be marked unsupported.
- Latency is measured per API call from one machine${meta.models.length > 1 ? ', with up to a few videos in flight at once' : ''}, and depends on OpenAI's load at the time.${transportRetries ? ` ${transportRetries} of ${sum(pipelineSteps.map((r) => r.calls))} pipeline calls failed at the transport level (a timeout or HTTP error) and succeeded on the SDK's automatic retry. The wait for the failed attempt is included in latency, since a user waits for it too, and it explains the long tails (p95) in a few steps.` : ''}
- For GPT-6 models the web-search content tokens are assumed to be included in the reported input tokens. Check the OpenAI billing dashboard if exact web-search cost matters.
- Reading links that return 401/403/429 often work in a browser: some sites refuse automated clients. They're reported apart from broken links.
${meta.stopped ? `- **This run stopped early**: ${meta.stopped}. Missing results are listed under Failures.\n` : ''}
## Reproduce

\`\`\`
pnpm eval --validate          # fetch and check the transcripts (cached)
pnpm eval --dry-run           # print the estimated cost, spend nothing
pnpm eval --budget 15         # run everything; stops before going over the budget
pnpm eval --rejudge           # judge cached outputs again, no pipeline calls
\`\`\`
`;
  writeFileSync(RESULTS_FILE, md);
  writeJson(cachePath('runs', `${meta.startedAt.replace(/[:.]/g, '-')}.json`), {
    meta,
    validation,
    results: pairs.map((p) => ({
      videoId: p.video.id,
      model: p.model,
      checks: p.output?.checks,
      steps: p.output ? allSteps(p.output).map((r) => ({ ...r, value: undefined })) : [],
      judgments: p.judge?.judgments.map((j) => ({ ...j, evidence: undefined })),
      judgeErrors: p.judge?.errors,
    })),
  });
  return RESULTS_FILE;
}
