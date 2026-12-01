/**
 * Turns the eval cache into the rows the app would have written for each demo video.
 *
 * The eval harness runs the app's own generators step by step (evals/pipeline.ts), so
 * each cached step is exactly what the app would produce. What the app's orchestrators
 * add on top (generateBreakdown, generateQuiz, generateReadings) is repeated here, minus
 * the model calls. No network, no database.
 */
import type { PipelineResult } from '../evals/pipeline';
import type { UrlCheck } from '../evals/checks';
import { cachePath, readJson } from '../evals/util';
import type { VideoBreakdown, VideoDetails } from '../routes/videos/types';
import type { Breakdown } from '../routes/breakdown/types';
import type { QuizTopicInternal } from '../routes/quiz/types';
import type { ReadingTopic } from '../routes/readings/types';
import type { RoadmapContent } from '../routes/roadmap/types';
import { formatClock } from '../shared/utils/formatClock';
import type { RecommendedContent } from '../routes/user/types';
import {
  DEMO_MODEL, DEMO_NOTES, DEMO_PROGRESS, DEMO_ROADMAP_ADDITIONS, DEMO_ROADMAP_GOAL, DEMO_TIMESTAMP_NOTES, DEMO_VIDEO_IDS, KNOWN_BROKEN_LINKS,
  MISLABELLED_ROADMAP_LINKS, type NoteBlock,
} from './content';
import {
  recommendationsCacheFile, roadmapCacheFile, topicReadingsCacheFile, type CachedRecommendations, type CachedRoadmap,
  type CachedTopicReadings, type LinkCheck,
} from './generated';

export interface DemoVideoSource {
  youtubeId: string;
  title: string; // the video's YouTube title, as the app stores it
  duration: number; // seconds
  result: PipelineResult;
  /** Readings for the topics after the first (demo/readings.ts); the eval made the first topic's. */
  moreReadings: CachedTopicReadings;
}

/** One video's rows, without the ids that link them (database.ts fills those in). */
export interface DemoVideoRows {
  video: {
    youtubeVideoId: string;
    title: string;
    description: string;
    duration: number;
    breakdown: VideoBreakdown;
    topics: unknown;
  };
  breakdown: Breakdown;
  quiz: { title: string; topics: QuizTopicInternal[] };
  readings: { topics: ReadingTopic[] };
  messages: { message: string; isUserMessage: boolean }[];
  droppedReadings: { url: string; reason: string }[];
}

const SINGLE_STEPS = ['breakdown', 'simplifiedChapters', 'description', 'titleOverview', 'keyTakeaways', 'mindMap', 'readings'] as const;
const CHAT_TURNS = 3;

/** Problems that would make a demo video incomplete; empty when it can be seeded. */
export function checkDemoVideo(youtubeId: string, result: PipelineResult | undefined, details: Partial<VideoDetails> | undefined): string[] {
  if (!result) return [`no cached output at outputs/${youtubeId}/${DEMO_MODEL}.json`];
  const problems: string[] = [];
  if (result.model !== DEMO_MODEL) problems.push(`output is from ${result.model}, not ${DEMO_MODEL}`);
  if (!details?.title || !details.duration) problems.push(`no title or duration in transcripts/${youtubeId}.json`);

  const steps = result.steps;
  for (const name of SINGLE_STEPS) {
    const step = steps[name];
    if (!step) problems.push(`step ${name} is missing`);
    else if (!step.ok || step.value === undefined) problems.push(`step ${name} failed${step.error ? `: ${step.error}` : ''}`);
  }

  const topicCount = steps.breakdown?.value?.topics.length ?? 0;
  for (const name of ['topicEnhancement', 'quiz'] as const) {
    const items = steps[name] ?? [];
    if (items.length !== topicCount) problems.push(`step ${name} has ${items.length} items for ${topicCount} topics`);
    items.forEach((item) => {
      if (!item.ok || item.value === undefined) problems.push(`step ${name}[${item.item}] failed${item.error ? `: ${item.error}` : ''}`);
    });
  }

  const chat = steps.chat ?? [];
  if (chat.length !== CHAT_TURNS) problems.push(`chat has ${chat.length} turns, expected ${CHAT_TURNS}`);
  chat.forEach((turn, i) => {
    if (!turn.question || !turn.answer.ok || !turn.answer.value) problems.push(`chat turn ${i + 1} has no answer`);
  });

  const checked = new Set((result.checks.readingUrls ?? []).map((check) => check.url));
  for (const reading of steps.readings?.value?.readings ?? []) {
    if (!checked.has(reading.url)) problems.push(`reading ${reading.url} has no link check`);
  }
  return problems;
}

/** Problems with the readings for a video's topics after the first; empty when every topic has them. */
export function checkDemoReadings(result: PipelineResult, cached: CachedTopicReadings | undefined): string[] {
  const topics = result.steps.breakdown?.value?.topics ?? [];
  if (topics.length <= 1) return [];
  if (!cached) return [`no readings for topics 2-${topics.length} (run pnpm --filter @notetube/api demo:readings --run)`];
  const problems: string[] = [];
  const checked = new Set(cached.readingUrls.map((check) => check.url));
  for (let index = 1; index < topics.length; index++) {
    const topic = cached.topics.find((t) => t.index === index);
    if (!topic) problems.push(`topic ${index} has no readings (run pnpm --filter @notetube/api demo:readings --run)`);
    else if (!topic.step.ok || !topic.step.value) problems.push(`topic ${index}'s readings failed${topic.step.error ? `: ${topic.step.error}` : ''}`);
    for (const reading of topic?.step.value?.readings ?? []) {
      if (!checked.has(reading.url)) problems.push(`reading ${reading.url} has no link check`);
    }
  }
  return problems;
}

/**
 * Load all the demo videos from the eval cache. Throws one error listing every
 * problem with every video, so nothing is written unless all of them are complete.
 */
export function loadDemoVideos(): Map<string, DemoVideoSource> {
  const sources = new Map<string, DemoVideoSource>();
  const problems: string[] = [];
  for (const youtubeId of DEMO_VIDEO_IDS) {
    const result = readJson<PipelineResult>(cachePath('outputs', youtubeId, `${DEMO_MODEL}.json`));
    const details = readJson<{ details: VideoDetails }>(cachePath('transcripts', `${youtubeId}.json`))?.details;
    const moreReadings = readJson<CachedTopicReadings>(topicReadingsCacheFile(youtubeId));
    const videoProblems = checkDemoVideo(youtubeId, result, details);
    if (videoProblems.length === 0) videoProblems.push(...checkDemoReadings(result!, moreReadings));
    if (videoProblems.length > 0) {
      problems.push(...videoProblems.map((p) => `${youtubeId}: ${p}`));
    } else {
      sources.set(youtubeId, { youtubeId, title: details!.title, duration: details!.duration, result: result!, moreReadings: moreReadings! });
    }
  }
  if (problems.length > 0) {
    throw new Error(`The eval cache is missing demo content (run pnpm eval for ${DEMO_MODEL} first):\n  ${problems.join('\n  ')}`);
  }
  return sources;
}

/**
 * Timestamp notes the demo user couldn't have written: past the part of the video they've
 * watched (all of a finished video, the watched fraction of the others, none of an unwatched one).
 */
export function checkDemoTimestampNotes(sources: Map<string, DemoVideoSource>): string[] {
  const problems: string[] = [];
  for (const { videoId, timestamps } of [...DEMO_NOTES, ...DEMO_TIMESTAMP_NOTES]) {
    const duration = sources.get(videoId)?.duration ?? 0;
    const completed = DEMO_PROGRESS.completed.some((c) => c.videoId === videoId);
    const fraction = completed ? 1 : DEMO_PROGRESS.partlyWatched.find((p) => p.videoId === videoId)?.fraction ?? 0;
    const watched = Math.round(duration * fraction);
    for (const [seconds] of timestamps) {
      if (seconds > watched) problems.push(`${videoId}: a timestamp note at ${formatClock(seconds)} is past the ${formatClock(watched)} watched`);
    }
  }
  return problems;
}

/**
 * Why a reading's link counts as confirmed broken, or undefined to keep it.
 * A 401/403/429 or a bot-check page only means the site refused the checker, so those stay.
 */
export function brokenLinkReason(check: UrlCheck | undefined): string | undefined {
  if (!check) return undefined;
  if (KNOWN_BROKEN_LINKS[check.url]) return KNOWN_BROKEN_LINKS[check.url];
  if (check.status === 404 || check.status === 410) return `HTTP ${check.status}`;
  if (check.status === undefined && check.error && /ENOTFOUND|EAI_NONAME/i.test(check.error)) return `DNS error (${check.error})`;
  return undefined;
}

/**
 * A subtopic timestamp in the app's current clock format. The cached outputs predate the
 * fix that shows an hour or more as h:mm:ss, so "246:51" becomes "4:06:51".
 */
export function currentClockFormat(timestamp: string): string {
  const parts = timestamp.split(':').map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) return timestamp;
  return formatClock(parts.reduce((total, n) => total * 60 + n, 0));
}

/** The rows the app would hold for one video. Pure: chapter transcripts are left out. */
export function buildDemoVideoRows(source: DemoVideoSource): DemoVideoRows {
  const steps = source.result.steps;
  const byItem = <T extends { item?: string }>(items: T[]) => [...items].sort((a, b) => Number(a.item) - Number(b.item));

  // The transcripts are the creators' words and only chat needs them, which is off in the demo.
  // The field stays (empty) so the JSON still matches VideoBreakdown.
  const sourceBreakdown = steps.breakdown.value!;
  const breakdown: VideoBreakdown = {
    ...sourceBreakdown,
    topics: sourceBreakdown.topics.map((topic) => ({
      ...topic,
      chapters: topic.chapters.map((chapter) => ({ ...chapter, transcript: '' })),
    })),
  };

  const { title, overview } = steps.titleOverview!.value!;

  // As generateQuiz does: question ids run 1..N across all topics.
  let questionId = 1;
  const quizTopics = byItem(steps.quiz!).map(({ value }) => ({
    name: value!.name,
    questions: value!.questions.map((q) => ({ ...q, id: questionId++, userAnswer: null })),
  }));

  // As generateReadings does: every topic's readings, ids running 1..N across topics. The eval made
  // the first topic's, demo/readings.ts the rest. Confirmed-broken links are left out, and so is a
  // topic left with none.
  const checks = new Map(
    [...(source.result.checks.readingUrls ?? []), ...source.moreReadings.readingUrls].map((check) => [check.url, check])
  );
  const topicReadings = [
    { index: 0, value: steps.readings!.value! },
    ...source.moreReadings.topics.map((t) => ({ index: t.index, value: t.step.value! })),
  ].sort((a, b) => a.index - b.index);
  const droppedReadings: DemoVideoRows['droppedReadings'] = [];
  let readingId = 1;
  const readingTopics = topicReadings.flatMap(({ index, value }) => {
    const readings = value.readings.flatMap((reading) => {
      const reason = brokenLinkReason(checks.get(reading.url));
      if (reason) {
        droppedReadings.push({ url: reading.url, reason });
        return [];
      }
      return [{ ...reading, id: readingId++, completed: false }];
    });
    return readings.length > 0 ? [{ topic: sourceBreakdown.topics[index].topic, description: value.description, readings }] : [];
  });

  return {
    video: {
      youtubeVideoId: source.youtubeId,
      title: source.title,
      description: steps.description!.value!,
      duration: source.duration,
      breakdown,
      topics: steps.simplifiedChapters!.value!,
    },
    // As generateBreakdown assembles it; the quiz reuses the breakdown's title (generateOrReuseTitle).
    breakdown: {
      title,
      videoDuration: source.duration,
      overview,
      mainTopics: byItem(steps.topicEnhancement!).map(({ value }) => ({
        ...value!,
        subtopics: value!.subtopics.map((s) => ({ ...s, timestamp: currentClockFormat(s.timestamp) })),
      })),
      keyTakeaways: steps.keyTakeaways!.value!,
      conceptMap: steps.mindMap!.value!,
    },
    quiz: { title, topics: quizTopics },
    readings: { topics: readingTopics },
    messages: steps.chat!.flatMap((turn) => [
      { message: turn.question, isUserMessage: true },
      { message: turn.answer.value!, isUserMessage: false },
    ]),
    droppedReadings,
  };
}

// ---------------------------------------------------------------------------
// Roadmap
// ---------------------------------------------------------------------------

/** Problems that would make the cached roadmap unusable; empty when it can be seeded. */
export function checkDemoRoadmap(cached: CachedRoadmap | undefined): string[] {
  if (!cached) return ['no cached roadmap at demo/roadmap.json (run pnpm --filter @notetube/api demo:generate --run)'];
  const problems: string[] = [];
  if (cached.model !== DEMO_MODEL) problems.push(`roadmap is from ${cached.model}, not ${DEMO_MODEL}`);
  if (cached.goal !== DEMO_ROADMAP_GOAL) problems.push(`roadmap was generated for "${cached.goal}", not "${DEMO_ROADMAP_GOAL}"`);
  if (cached.roadmap.topics.length === 0) problems.push('roadmap has no topics');
  const checked = new Map(cached.linkChecks.map((c) => [c.link, c]));
  for (const link of cached.roadmap.topics.flatMap((t) => t.resources.map((r) => r.link))) {
    if (checked.get(link)?.status === undefined) problems.push(`roadmap link ${link} has no completed oEmbed check`);
  }
  return problems;
}

/** Load the roadmap generated by demo/generateRoadmap.ts; throws listing every problem. */
export function loadDemoRoadmap(): CachedRoadmap {
  const cached = readJson<CachedRoadmap>(roadmapCacheFile());
  const problems = checkDemoRoadmap(cached);
  if (problems.length > 0) throw new Error(`The cached demo roadmap isn't usable:\n  ${problems.join('\n  ')}`);
  return cached!;
}

function unresolvedReason(check: LinkCheck | undefined): string | undefined {
  return check?.ok ? undefined : `doesn't resolve on YouTube (${check?.error ?? `oEmbed HTTP ${check?.status}`})`;
}

/**
 * The roadmap as the app would save it, minus links that don't resolve or are mislabelled,
 * plus the resources the demo user added (DEMO_ROADMAP_ADDITIONS, first in their topic). Pure.
 */
export function buildDemoRoadmap(cached: CachedRoadmap): { content: RoadmapContent; dropped: { link: string; reason: string }[] } {
  const checks = new Map(cached.linkChecks.map((c) => [c.link, c]));
  const dropped: { link: string; reason: string }[] = [];
  const topics = cached.roadmap.topics.map((topic, i) => ({
    ...topic,
    resources: [
      ...(i === DEMO_ROADMAP_ADDITIONS.topic ? DEMO_ROADMAP_ADDITIONS.resources : []),
      ...topic.resources.filter((r) => {
        const reason = unresolvedReason(checks.get(r.link)) ?? MISLABELLED_ROADMAP_LINKS[r.link];
        if (reason) dropped.push({ link: r.link, reason });
        return !reason;
      }),
    ],
  }));
  return { content: { ...cached.roadmap, topics }, dropped };
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

/** Problems that would make the cached recommendations unusable; empty when they can be seeded. */
export function checkDemoRecommendations(cached: CachedRecommendations | undefined): string[] {
  if (!cached) return ['no cached recommendations at demo/recommendations.json (run pnpm --filter @notetube/api demo:generate --run)'];
  const problems: string[] = [];
  if (cached.model !== DEMO_MODEL) problems.push(`recommendations are from ${cached.model}, not ${DEMO_MODEL}`);
  if (cached.recommendations.length === 0) problems.push('there are no recommendations');
  const checked = new Map(cached.linkChecks.map((c) => [c.link, c]));
  for (const r of cached.recommendations) {
    if (checked.get(r.link)?.status === undefined) problems.push(`recommendation link ${r.link} has no completed oEmbed check`);
  }
  return problems;
}

/** Load the recommendations made by demo/generate.ts; throws listing every problem. */
export function loadDemoRecommendations(): CachedRecommendations {
  const cached = readJson<CachedRecommendations>(recommendationsCacheFile());
  const problems = checkDemoRecommendations(cached);
  if (problems.length > 0) throw new Error(`The cached demo recommendations aren't usable:\n  ${problems.join('\n  ')}`);
  return cached!;
}

/** The recommendations whose links resolve on YouTube. Pure. */
export function buildDemoRecommendations(cached: CachedRecommendations): { recommendations: RecommendedContent[]; dropped: { link: string; reason: string }[] } {
  const checks = new Map(cached.linkChecks.map((c) => [c.link, c]));
  const dropped: { link: string; reason: string }[] = [];
  const recommendations = cached.recommendations.filter((r) => {
    const reason = unresolvedReason(checks.get(r.link));
    if (reason) dropped.push({ link: r.link, reason });
    return !reason;
  });
  return { recommendations, dropped };
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A hand-written note as the notes editor (TipTap) saves it: its JSON document and its HTML. Pure. */
export function buildNote(blocks: NoteBlock[]): { content: unknown; contentHtml: string } {
  const text = (t: string) => [{ type: 'text', text: t }];
  const paragraph = (t: string) => ({ type: 'paragraph', content: text(t) });
  const content = {
    type: 'doc',
    content: blocks.map(([kind, value]) => {
      if (kind === 'h2') return { type: 'heading', attrs: { level: 2 }, content: text(value) };
      if (kind === 'p') return paragraph(value);
      return {
        type: kind === 'ul' ? 'bulletList' : 'orderedList',
        ...(kind === 'ol' ? { attrs: { start: 1 } } : {}),
        content: value.map((item) => ({ type: 'listItem', content: [paragraph(item)] })),
      };
    }),
  };
  const contentHtml = blocks
    .map(([kind, value]) => {
      if (kind === 'h2') return `<h2>${escapeHtml(value)}</h2>`;
      if (kind === 'p') return `<p>${escapeHtml(value)}</p>`;
      return `<${kind}>${value.map((item) => `<li><p>${escapeHtml(item)}</p></li>`).join('')}</${kind}>`;
    })
    .join('');
  return { content, contentHtml };
}

// ---------------------------------------------------------------------------
// Quiz results
// ---------------------------------------------------------------------------

/**
 * A quiz as the app saves it once taken: every question answered, `round(score x questions)`
 * of them right and the wrong ones spread evenly through it (a wrong answer is the next choice
 * along). Pure.
 */
export function takeQuiz(topics: QuizTopicInternal[], score: number): { topics: QuizTopicInternal[]; correct: number } {
  const total = topics.reduce((n, t) => n + t.questions.length, 0);
  const correct = Math.round(score * total);
  const wrong = total - correct;
  const wrongAt = new Set(Array.from({ length: wrong }, (_, k) => Math.floor(((k + 0.5) * total) / wrong)));
  let index = 0;
  return {
    correct,
    topics: topics.map((topic) => ({
      ...topic,
      questions: topic.questions.map((q) => {
        const isWrong = wrongAt.has(index++);
        return { ...q, userAnswer: isWrong ? (q.correctAnswer + 1) % Math.max(q.choices.length, 2) : q.correctAnswer };
      }),
    })),
  };
}
