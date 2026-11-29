/**
 * LLM-as-judge for one (video, model) pipeline result. The judge model is set
 * with EVAL_JUDGE_MODEL and must differ from the models being compared.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { generateStructured } from '../../lib/llm';
import type { Chapter, VideoBreakdown, VideoDetails } from '../../routes/videos/types';
import { runStep, type StepRecord } from '../context';
import { isBotCheck } from '../checks';
import type { PipelineResult } from '../pipeline';
import { cachePath, clip, formatSegments, formatTime, readJson, safeName, seededRandom, sha256, transcriptRange, writeJson, type EvalVideo } from '../util';
import {
  breakdownJudgePrompt, chapterJudgePrompt, chatJudgePrompt, quizJudgePrompt, readingsJudgePrompt,
  type JudgePrompt, type ReadingEvidence,
} from './prompts';
import type { ChatQuestion } from './questions';
import { JudgmentSchema } from './schemas';

export const CATEGORIES = ['breakdown', 'chapters', 'quiz', 'chat', 'readings'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Judgment {
  id: string; // stable across runs: category, video, model, item, criterion
  category: Category;
  videoId: string;
  model: string;
  judgeModel: string;
  item: string; // e.g. "chapter 0:00-1:45", "topic 2 q1", "question 3", "reading 1"
  criterion: string;
  score: number;
  reason: string;
  judged: string; // the generated content that was judged (short)
  evidence: string; // what the judge saw as ground truth (transcript excerpt etc.), kept in .cache only
}

/** A quiz question whose underlying claim in the video the judge considers wrong or misleading. */
export interface VideoClaimFlag { videoId: string; model: string; item: string; judged: string; reason: string }

export interface JudgeResult {
  videoId: string;
  model: string;
  judgeModel: string;
  fingerprint: string;
  judgedAt: string;
  judgments: Judgment[];
  videoClaimFlags: VideoClaimFlag[];
  quizQuestions: { generated: number; judged: number };
  errors: { category: Category; item: string; error: string }[];
  steps: StepRecord[]; // for judge cost and latency
}

const JUDGE_SOURCES = ['prompts.ts', 'schemas.ts', 'run.ts'];

/** Quiz judging is the largest judge cost, so at most this many questions are judged per video and model. */
export const QUIZ_JUDGE_LIMIT = 8;

/**
 * Up to QUIZ_JUDGE_LIMIT questions, picked by a shuffle seeded with the video
 * and model, so re-runs of the same outputs judge the same questions.
 * Returns [topic index, question index] pairs in their original order.
 */
export function sampleQuizQuestions(questionCounts: number[], seed: string, limit = QUIZ_JUDGE_LIMIT): [number, number][] {
  const all = questionCounts.flatMap((n, t) => Array.from({ length: n }, (_, q) => [t, q] as [number, number]));
  const rand = seededRandom(seed);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, limit).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

export function judgeFingerprint(judgeModel: string, effort: string, output: PipelineResult): string {
  const sources = JUDGE_SOURCES.map((f) => readFileSync(join(__dirname, f), 'utf8')).join('\n');
  return sha256([judgeModel, effort, output.fingerprint, sources].join('\n'));
}

export const judgmentsFile = (videoId: string, model: string) => cachePath('judgments', videoId, `${safeName(model)}.json`);
export const loadJudgments = (videoId: string, model: string) => readJson<JudgeResult>(judgmentsFile(videoId, model));

/** The chapters covering 1/6, 1/2 and 5/6 of the video, so both models are judged on the same moments. */
export function sampleChapters(bd: VideoBreakdown, durationSec: number): Chapter[] {
  const chapters = bd.topics.flatMap((t) => t.chapters).sort((a, b) => a.startTime - b.startTime);
  const picked: Chapter[] = [];
  for (const f of [1 / 6, 1 / 2, 5 / 6]) {
    const t = f * durationSec;
    const hit =
      chapters.find((c) => c.startTime <= t && t < c.endTime) ??
      [...chapters].sort((a, b) => Math.abs((a.startTime + a.endTime) / 2 - t) - Math.abs((b.startTime + b.endTime) / 2 - t))[0];
    if (hit && !picked.includes(hit)) picked.push(hit);
  }
  return picked;
}

const span = (start: number, end: number) => `${formatTime(start)}-${formatTime(end)}`;

export async function judgeOutput(
  video: EvalVideo,
  details: VideoDetails,
  output: PipelineResult,
  questions: ChatQuestion[],
  judgeModel: string,
  effort: string
): Promise<JudgeResult> {
  const result: JudgeResult = {
    videoId: video.id, model: output.model, judgeModel, fingerprint: judgeFingerprint(judgeModel, effort, output),
    judgedAt: new Date().toISOString(), judgments: [], videoClaimFlags: [], errors: [], steps: [],
    quizQuestions: { generated: 0, judged: 0 },
  };
  const segs = details.transcript;

  /** What each itemId in a judge prompt refers to: its label in reports and the content that was judged. */
  type Items = Record<string, { label: string; judged: string; evidence?: string }>;

  async function judge(category: Category, stepItem: string, built: JudgePrompt, evidence: string, items: Items) {
    const step = await runStep({ videoId: video.id, model: judgeModel, step: `judge-${category}`, item: stepItem }, () =>
      generateStructured('evalJudge', JudgmentSchema, built.prompt, { name: 'judgment' })
    );
    result.steps.push({ ...step, value: undefined });
    if (!step.ok || !step.value) {
      result.errors.push({ category, item: stepItem, error: step.error ?? 'no reply' });
      return;
    }
    for (const want of built.expected) {
      const got = step.value.judgments.find((j) => j.itemId === want.itemId && j.criterion === want.criterion);
      const info = items[want.itemId];
      if (!got || !info) {
        result.errors.push({ category, item: stepItem, error: `judge did not score ${want.itemId}/${want.criterion}` });
        continue;
      }
      result.judgments.push({
        id: sha256([category, video.id, output.model, info.label, want.criterion].join('|')).slice(0, 12),
        category, videoId: video.id, model: output.model, judgeModel, item: info.label, criterion: want.criterion,
        score: got.score, reason: got.reason, judged: info.judged, evidence: info.evidence ?? evidence,
      });
    }
    if (category === 'quiz') {
      for (const f of step.value.videoClaimFlags) {
        const info = items[f.itemId];
        if (info) result.videoClaimFlags.push({ videoId: video.id, model: output.model, item: info.label, judged: info.judged, reason: f.reason });
      }
    }
  }

  const bd = output.steps.breakdown.value;
  const tasks: Promise<void>[] = [];
  if (bd) {
    // Breakdown vs. the full transcript
    tasks.push(judge('breakdown', 'summary', breakdownJudgePrompt(formatSegments(segs), bd), '(the full transcript)', {
      breakdown: { label: 'summary', judged: clip(bd.overallSummary, 1500) },
    }));

    // Three sampled chapters vs. their own time range
    for (const ch of sampleChapters(bd, details.duration)) {
      const label = `chapter ${span(ch.startTime, ch.endTime)}`;
      const excerpt = transcriptRange(segs, ch.startTime, ch.endTime);
      tasks.push(judge('chapters', label, chapterJudgePrompt(excerpt, ch), excerpt, {
        chapter: { label, judged: `${ch.title}: ${ch.summary}` },
      }));
    }

    // A seeded sample of quiz questions vs. their topic's transcript, one judge call per topic
    const quiz = output.steps.quiz ?? [];
    const counts = bd.topics.map((_, i) => quiz[i]?.value?.questions.length ?? 0);
    const sampled = sampleQuizQuestions(counts, `quiz-sample|${video.id}|${output.model}`);
    result.quizQuestions = { generated: counts.reduce((a, b) => a + b, 0), judged: sampled.length };
    for (const t of [...new Set(sampled.map(([topicIndex]) => topicIndex))]) {
      const topic = bd.topics[t];
      const picked = sampled.filter(([ti]) => ti === t).map(([, qi]) => ({ qi, q: quiz[t].value!.questions[qi] }));
      const excerpt = topic.chapters.map((c) => transcriptRange(segs, c.startTime, c.endTime, 40_000 / topic.chapters.length)).join('\n');
      const asked = picked.map(({ q }) => ({ question: q.question, choices: q.choices.map((c) => c.choice), correct: q.choices[q.correctAnswer]?.choice ?? '(invalid answer index)' }));
      const items: Items = {};
      asked.forEach((q, j) => {
        items[`q${j + 1}`] = { label: `topic ${t + 1} q${picked[j].qi + 1}`, judged: `${q.question} | choices: ${q.choices.join(' / ')} | marked: ${q.correct}` };
      });
      tasks.push(judge('quiz', `topic ${t + 1}`, quizJudgePrompt(excerpt, topic.topic, asked), excerpt, items));
    }

    // Chat answers vs. the part of the video that answers the question
    output.steps.chat?.forEach((turn, i) => {
      const q = questions[i];
      if (!turn.answer.ok || !turn.answer.value || !q) return;
      const excerpt = transcriptRange(segs, q.answerStartSec - 30, q.answerEndSec + 30, 20_000);
      tasks.push(judge('chat', `question ${i + 1}`, chatJudgePrompt(excerpt, q.question, q.referenceAnswer, turn.answer.value),
        `Reference answer: ${q.referenceAnswer}\n\n${excerpt}`,
        { answer: { label: `question ${i + 1}`, judged: `Q: ${q.question}\nA: ${clip(turn.answer.value, 1500)}` } }));
    });

    // Readings for the first topic
    const readings = output.steps.readings?.value?.readings;
    if (readings?.length) {
      const checks = output.checks.readingUrls ?? [];
      const evidence: ReadingEvidence[] = readings.map((r, j) => {
        const c = checks[j];
        const botCheck = c ? isBotCheck(c) : false;
        const linkStatus = !c?.status
          ? `error: ${c?.error ?? 'not checked'}`
          : botCheck
            ? `HTTP ${c.status}, but the site showed a bot check instead of the page (it may work in a browser)`
            : `HTTP ${c.status}${c.blocked ? ' (the site may refuse automated clients; it may work in a browser)' : ''}`;
        return {
          title: r.title, url: r.url, source: r.source, excerpt: r.excerpt, linkStatus,
          pageTitle: botCheck ? undefined : c?.pageTitle, pageSnippet: botCheck ? undefined : c?.snippet,
        };
      });
      const items: Items = {};
      evidence.forEach((r, j) => {
        items[`r${j + 1}`] = {
          label: `reading ${j + 1}`,
          judged: `${r.title} (${r.url}), source "${r.source}": ${r.excerpt}`,
          evidence: `${r.linkStatus}\nPage title: ${r.pageTitle ?? '(not available)'}\n${r.pageSnippet ?? '(page text not available)'}`,
        };
      });
      const topic = bd.topics[0];
      tasks.push(judge('readings', 'topic 1',
        readingsJudgePrompt({ name: topic.topic, description: topic.description, chapterTitles: topic.chapters.map((c) => c.title) }, evidence),
        evidence.map((r) => `${r.url} [${r.linkStatus}] ${r.pageTitle ?? ''}\n${r.pageSnippet ?? ''}`).join('\n\n'), items));
    }
  }
  await Promise.all(tasks);
  writeJson(judgmentsFile(video.id, output.model), result);
  return result;
}
