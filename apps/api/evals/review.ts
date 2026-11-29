/**
 * Hand-check the judge: export a stratified random sample of judgments with
 * their evidence, then score how often a person agrees with the judge.
 * Both files live in .cache/ because the evidence quotes the transcripts.
 */
import { readFileSync, writeFileSync } from 'fs';
import { CATEGORIES, type Judgment } from './judge/run';
import { cachePath, readJson, seededRandom, writeJson, type EvalVideo } from './util';

export const REVIEW_MD = cachePath('human-review.md');
export const REVIEW_CSV = cachePath('human-review.csv');

/** Round-robin over categories so each is represented, in a seeded random order. */
export function sampleJudgments(judgments: Judgment[], n: number, seed = 'notetube-human-review'): Judgment[] {
  const rand = seededRandom(seed);
  const shuffle = <T>(xs: T[]) => {
    const a = [...xs].sort((x, y) => (x as Judgment).id.localeCompare((y as Judgment).id)); // stable input order
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const pools = CATEGORIES.map((c) => shuffle(judgments.filter((j) => j.category === c)));
  const picked: Judgment[] = [];
  while (picked.length < n && pools.some((p) => p.length)) {
    for (const pool of pools) if (pool.length && picked.length < n) picked.push(pool.shift()!);
  }
  return picked;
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

export function exportReview(judgments: Judgment[], videos: EvalVideo[], n = 20): { md: string; csv: string; count: number } {
  const sample = sampleJudgments(judgments, n);
  const byId = new Map(videos.map((v) => [v.id, v]));
  const md = [
    '# Judge spot-check',
    '',
    `${sample.length} judgments picked at random (spread across categories). For each, read what was judged and the evidence, decide your own 1-5 score with the same rubric (see apps/api/evals/judge/prompts.ts), and put it in the human_score column of human-review.csv. Then run \`pnpm eval --agreement\`.`,
    '',
    'This file quotes video transcripts: keep it out of git.',
    '',
    ...sample.flatMap((j, i) => {
      const v = byId.get(j.videoId);
      const evidence = j.evidence.length > 6000 ? `${j.evidence.slice(0, 6000)}\n[… truncated …]` : j.evidence;
      return [
        `## R${String(i + 1).padStart(2, '0')} · ${j.category} · ${j.criterion}`,
        '',
        `- Video: ${v ? `${v.title} (${v.url})` : j.videoId}`,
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
    }),
  ].join('\n');
  const csv = [
    'review_id,judgment_id,category,criterion,video,model,item,judge_score,human_score,notes',
    ...sample.map((j, i) =>
      [`R${String(i + 1).padStart(2, '0')}`, j.id, j.category, j.criterion, j.videoId, j.model, j.item, String(j.score), '', ''].map(csvField).join(',')
    ),
  ].join('\n') + '\n';
  writeFileSync(REVIEW_MD, md);
  writeFileSync(REVIEW_CSV, csv);
  return { md: REVIEW_MD, csv: REVIEW_CSV, count: sample.length };
}

export interface Agreement {
  rated: number;
  exact: number;
  within1: number;
  passAgree: number; // both >= 4, or both <= 3
  byCategory: Record<string, { rated: number; exact: number; within1: number }>;
}

export function agreementFrom(rows: { category: string; judge: number; human: number }[]): Agreement {
  const a: Agreement = { rated: 0, exact: 0, within1: 0, passAgree: 0, byCategory: {} };
  for (const r of rows) {
    const c = (a.byCategory[r.category] ??= { rated: 0, exact: 0, within1: 0 });
    a.rated++; c.rated++;
    if (r.judge === r.human) { a.exact++; c.exact++; }
    if (Math.abs(r.judge - r.human) <= 1) { a.within1++; c.within1++; }
    if ((r.judge >= 4) === (r.human >= 4)) a.passAgree++;
  }
  return a;
}

/** Read the filled-in CSV, save the agreement for RESULTS.md, and return it. */
export function scoreAgreement(): Agreement {
  const rows = parseCsv(readFileSync(REVIEW_CSV, 'utf8'));
  const [head, ...body] = rows;
  const col = (name: string) => head.indexOf(name);
  const rated = body
    .map((r) => ({ category: r[col('category')], judge: Number(r[col('judge_score')]), human: Number(r[col('human_score')]) }))
    .filter((r) => Number.isInteger(r.human) && r.human >= 1 && r.human <= 5);
  const a = agreementFrom(rated);
  writeJson(cachePath('agreement.json'), a);
  return a;
}

export const savedAgreement = () => readJson<Agreement>(cachePath('agreement.json'));
