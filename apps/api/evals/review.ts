/**
 * Hand-check the judge: export samples of judgments with their evidence for a
 * person to score, then measure how often they agree with the judge.
 *
 * - human-review.md/.csv: a random sample, spread across categories.
 * - human-review-lowest.md/.csv: the lowest judge scores, to check the judge's low scores too.
 *
 * All four files live in .cache/ because the evidence quotes the transcripts.
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { CATEGORIES, loadJudgments, type Judgment } from './judge/run';
import { cachePath, readJson, seededRandom, writeJson, type EvalVideo } from './util';

export const REVIEW_MD = cachePath('human-review.md');
export const REVIEW_CSV = cachePath('human-review.csv');
export const LOWEST_MD = cachePath('human-review-lowest.md');
export const LOWEST_CSV = cachePath('human-review-lowest.csv');

/** A seeded shuffle of judgments, independent of their input order. */
function shuffled(judgments: Judgment[], rand: () => number): Judgment[] {
  const a = [...judgments].sort((x, y) => x.id.localeCompare(y.id)); // stable input order
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Round-robin over categories so each is represented, in a seeded random order. */
export function sampleJudgments(judgments: Judgment[], n: number, seed = 'notetube-human-review'): Judgment[] {
  const rand = seededRandom(seed);
  const pools = CATEGORIES.map((c) => shuffled(judgments.filter((j) => j.category === c), rand));
  const picked: Judgment[] = [];
  while (picked.length < n && pools.some((p) => p.length)) {
    for (const pool of pools) if (pool.length && picked.length < n) picked.push(pool.shift()!);
  }
  return picked;
}

/** The n lowest judge scores, from any category; ties are broken by a seeded shuffle, so re-exports pick the same ones. */
export function lowestJudgments(judgments: Judgment[], n: number, seed = 'notetube-lowest-review'): Judgment[] {
  return shuffled(judgments, seededRandom(seed)).sort((a, b) => a.score - b.score).slice(0, n); // sort is stable
}

const csvField = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim()));
}

/** One judgment as a section of the review markdown. `index` is 0-based (R01 is 0). */
export function reviewSection(j: Judgment, index: number, video?: EvalVideo): string[] {
  const evidence = j.evidence.length > 6000 ? `${j.evidence.slice(0, 6000)}\n[… truncated …]` : j.evidence;
  return [
    `## R${String(index + 1).padStart(2, '0')} · ${j.category} · ${j.criterion}`,
    '',
    `- Video: ${video ? `${video.title} (${video.url})` : j.videoId}`,
    `- Model judged: ${j.model}; judge: ${j.judgeModel}`,
    `- Item: ${j.item}`,
    '',
    '**What was judged**',
    '',
    '```text',
    j.judged,
    '```',
    '',
    '**Evidence the judge saw**',
    '',
    '```text',
    j.category === 'breakdown' ? `The full transcript (cached in .cache/transcripts/${j.videoId}.json), or watch the video.` : evidence,
    '```',
    '',
    `**Judge**: ${j.score}/5. ${j.reason}`,
    '',
  ];
}

function writeReview(sample: Judgment[], videos: EvalVideo[], files: { md: string; csv: string }, intro: string) {
  const byId = new Map(videos.map((v) => [v.id, v]));
  const md = [
    '# Judge spot-check',
    '',
    intro,
    '',
    'This file quotes video transcripts: keep it out of git.',
    '',
    ...sample.flatMap((j, i) => reviewSection(j, i, byId.get(j.videoId))),
  ].join('\n');
  const csv = [
    'review_id,judgment_id,category,criterion,video,model,item,judge_score,human_score,notes',
    ...sample.map((j, i) =>
      [`R${String(i + 1).padStart(2, '0')}`, j.id, j.category, j.criterion, j.videoId, j.model, j.item, String(j.score), '', ''].map(csvField).join(',')
    ),
  ].join('\n') + '\n';
  writeFileSync(files.md, md);
  writeFileSync(files.csv, csv);
  return { ...files, count: sample.length };
}

export function exportReview(judgments: Judgment[], videos: EvalVideo[], n = 20): { md: string; csv: string; count: number } {
  const sample = sampleJudgments(judgments, n);
  return writeReview(sample, videos, { md: REVIEW_MD, csv: REVIEW_CSV },
    `${sample.length} judgments picked at random (spread across categories). For each, read what was judged and the evidence, decide your own 1-5 score with the same rubric (see apps/api/evals/judge/prompts.ts), and put it in the human_score column of human-review.csv. Then run \`pnpm eval --agreement\`.`);
}

export function exportLowest(judgments: Judgment[], videos: EvalVideo[], n = 10): { md: string; csv: string; count: number } {
  const sample = lowestJudgments(judgments, n);
  return writeReview(sample, videos, { md: LOWEST_MD, csv: LOWEST_CSV },
    `The ${sample.length} judgments with the lowest judge scores (any category, both models; ties broken at random with a fixed seed). For each, read what was judged and the evidence, decide your own 1-5 score with the same rubric (see apps/api/evals/judge/prompts.ts), and put it in the human_score column of human-review-lowest.csv. Then run \`pnpm eval --agreement\`.`);
}

export interface Agreement {
  rated: number;
  exact: number;
  within1: number;
  passAgree: number; // both >= 4, or both <= 3
  byCategory: Record<string, { rated: number; exact: number; within1: number }>;
  judgeScores: Record<string, number>; // how many rated items had each judge score
}

export function agreementFrom(rows: { category: string; judge: number; human: number }[]): Agreement {
  const a: Agreement = { rated: 0, exact: 0, within1: 0, passAgree: 0, byCategory: {}, judgeScores: {} };
  for (const r of rows) {
    const c = (a.byCategory[r.category] ??= { rated: 0, exact: 0, within1: 0 });
    a.rated++; c.rated++;
    a.judgeScores[r.judge] = (a.judgeScores[r.judge] ?? 0) + 1;
    if (r.judge === r.human) { a.exact++; c.exact++; }
    if (Math.abs(r.judge - r.human) <= 1) { a.within1++; c.within1++; }
    if ((r.judge >= 4) === (r.human >= 4)) a.passAgree++;
  }
  return a;
}

export interface ReviewRow { reviewId: string; judgmentId: string; category: string; criterion: string; videoId: string; model: string; item: string; exportedScore: number; human: number }

/**
 * Pair each hand score with the judge's current score. A re-run can re-judge
 * an item after it was exported, so the score comes from the current
 * judgments (by id, or by video, model, item and criterion if the id changed),
 * never from the exported CSV. Items the judge no longer has are left out.
 */
export function pairWithCurrentScores(rows: ReviewRow[], current: (videoId: string, model: string) => Judgment[]) {
  const paired: { category: string; judge: number; human: number }[] = [];
  const changed: string[] = [];
  const missing: string[] = [];
  for (const r of rows) {
    const js = current(r.videoId, r.model);
    const j = js.find((x) => x.id === r.judgmentId) ?? js.find((x) => x.category === r.category && x.item === r.item && x.criterion === r.criterion);
    if (!j) { missing.push(r.reviewId); continue; }
    if (j.score !== r.exportedScore) changed.push(`${r.reviewId} (judge ${r.exportedScore} -> ${j.score})`);
    paired.push({ category: r.category, judge: j.score, human: r.human });
  }
  return { paired, changed, missing };
}

function readReviewRows(file: string): ReviewRow[] {
  const [head, ...body] = parseCsv(readFileSync(file, 'utf8'));
  const col = (name: string) => head.indexOf(name);
  return body
    .map((r) => ({
      reviewId: r[col('review_id')], judgmentId: r[col('judgment_id')], category: r[col('category')], criterion: r[col('criterion')],
      videoId: r[col('video')], model: r[col('model')], item: r[col('item')], exportedScore: Number(r[col('judge_score')]), human: Number(r[col('human_score')]),
    }))
    .filter((r) => Number.isInteger(r.human) && r.human >= 1 && r.human <= 5);
}

export interface SampleAgreement extends Agreement { file: string; exported: number; changed: string[]; missing: string[] }
export interface AgreementFile { random?: SampleAgreement; lowest?: SampleAgreement }

/** Read the filled-in CSVs (read only), save the agreement for RESULTS.md, and return it. */
export function scoreAgreement(): AgreementFile {
  const current = (videoId: string, model: string) => loadJudgments(videoId, model)?.judgments ?? [];
  const score = (file: string): SampleAgreement | undefined => {
    if (!existsSync(file)) return undefined;
    const exported = parseCsv(readFileSync(file, 'utf8')).length - 1;
    const { paired, changed, missing } = pairWithCurrentScores(readReviewRows(file), current);
    return { ...agreementFrom(paired), file, exported, changed, missing };
  };
  const result: AgreementFile = { random: score(REVIEW_CSV), lowest: score(LOWEST_CSV) };
  writeJson(cachePath('agreement.json'), result);
  return result;
}

export const savedAgreement = () => readJson<AgreementFile>(cachePath('agreement.json'));
