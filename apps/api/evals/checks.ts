/** Deterministic checks: no LLM involved. */
import { lookup } from 'dns/promises';
import { isIP } from 'net';
import type { VideoBreakdown } from '../routes/videos/types';
import { cachePath, errText, readJson, sha256, writeJson } from './util';

// ---------------------------------------------------------------------------
// Chapter coverage
// ---------------------------------------------------------------------------

export interface Span { start: number; end: number }

export interface Coverage {
  count: number;
  startsAtZero: boolean;
  firstStart: number;
  lastEnd: number;
  endDeltaSec: number; // lastEnd - duration
  endOk: boolean;
  gaps: { count: number; totalSec: number; maxSec: number };
  overlaps: { count: number; totalSec: number; maxSec: number };
  invalid: number; // chapters whose end is not after their start
  meanLengthSec: number;
  ok: boolean;
}

/** Boundaries within this many seconds count as touching (models round times). */
export const TOUCH_TOLERANCE_SEC = 1;
/** The last chapter may end this close to the video's end. */
export const endTolerance = (durationSec: number) => Math.max(5, 0.01 * durationSec);

export function chapterCoverage(spans: Span[], durationSec: number): Coverage {
  const sorted = [...spans].sort((a, b) => a.start - b.start || a.end - b.end);
  const gaps = { count: 0, totalSec: 0, maxSec: 0 };
  const overlaps = { count: 0, totalSec: 0, maxSec: 0 };
  let reach = sorted[0]?.end ?? 0; // furthest end so far, so a chapter inside another counts as overlap
  for (let i = 1; i < sorted.length; i++) {
    const delta = sorted[i].start - reach;
    if (delta > TOUCH_TOLERANCE_SEC) {
      gaps.count++; gaps.totalSec += delta; gaps.maxSec = Math.max(gaps.maxSec, delta);
    } else if (delta < -TOUCH_TOLERANCE_SEC) {
      const size = Math.min(-delta, sorted[i].end - sorted[i].start);
      overlaps.count++; overlaps.totalSec += size; overlaps.maxSec = Math.max(overlaps.maxSec, size);
    }
    reach = Math.max(reach, sorted[i].end);
  }
  const firstStart = sorted[0]?.start ?? NaN;
  const lastEnd = sorted.length ? reach : NaN;
  const startsAtZero = sorted.length > 0 && Math.abs(firstStart) <= TOUCH_TOLERANCE_SEC;
  const endOk = sorted.length > 0 && Math.abs(lastEnd - durationSec) <= endTolerance(durationSec);
  const invalid = sorted.filter((s) => !(s.end > s.start)).length;
  return {
    count: sorted.length,
    startsAtZero,
    firstStart,
    lastEnd,
    endDeltaSec: lastEnd - durationSec,
    endOk,
    gaps,
    overlaps,
    invalid,
    meanLengthSec: sorted.length ? sorted.reduce((n, s) => n + (s.end - s.start), 0) / sorted.length : 0,
    ok: sorted.length > 0 && startsAtZero && endOk && gaps.count === 0 && overlaps.count === 0 && invalid === 0,
  };
}

export const breakdownSpans = (bd: VideoBreakdown): Span[] =>
  bd.topics.flatMap((t) => t.chapters.map((c) => ({ start: c.startTime, end: c.endTime })));

export const simplifiedSpans = (topics: { chapters: { timestamp: number; duration: number }[] }[]): Span[] =>
  topics.flatMap((t) => t.chapters.map((c) => ({ start: c.timestamp, end: c.timestamp + c.duration })));

// ---------------------------------------------------------------------------
// Quiz structure
// ---------------------------------------------------------------------------

export interface QuizQuestionLike { question: string; choices: { choice: string }[]; correctAnswer: number }

export function quizIssues(q: QuizQuestionLike): string[] {
  const issues: string[] = [];
  if (q.choices.length !== 4) issues.push(`${q.choices.length} choices`);
  const distinct = new Set(q.choices.map((c) => c.choice.trim().toLowerCase()));
  if (distinct.size !== q.choices.length) issues.push('duplicate choices');
  if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0 || q.correctAnswer >= q.choices.length) {
    issues.push(`answer index ${q.correctAnswer}`);
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Topic routing
// ---------------------------------------------------------------------------

/** Topics (indices) with a chapter that overlaps the answer span; falls back to the nearest chapter's topic. */
export function goldTopics(bd: VideoBreakdown, answer: Span): number[] {
  const hits = bd.topics
    .map((t, i) => (t.chapters.some((c) => c.startTime < answer.end && c.endTime > answer.start) ? i : -1))
    .filter((i) => i >= 0);
  if (hits.length) return hits;
  let best = -1;
  let bestDist = Infinity;
  bd.topics.forEach((t, i) => t.chapters.forEach((c) => {
    const dist = Math.min(Math.abs(c.startTime - answer.end), Math.abs(c.endTime - answer.start));
    if (dist < bestDist) { bestDist = dist; best = i; }
  }));
  return best >= 0 ? [best] : [];
}

export interface Routing {
  selected: number[];
  gold: number[]; // topics with a chapter overlapping the answer span
  coverage: number; // share of the answer span covered by the selected topics' chapters (0-1)
  precision: number; // share of the selected topics that overlap the answer span
  hit: boolean; // the selected topics cover at least half of the answer span
}

/**
 * Did topic routing hand the chat model the part of the video with the answer?
 * Measured on the answer span rather than on whole topics, because a span can
 * graze a neighbouring topic.
 */
export function scoreRouting(bd: VideoBreakdown, selected: number[], answer: Span): Routing {
  const gold = goldTopics(bd, answer);
  const pieces = selected
    .flatMap((i) => bd.topics[i]?.chapters ?? [])
    .map((c) => [Math.max(c.startTime, answer.start), Math.min(c.endTime, answer.end)] as const)
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  let covered = 0;
  let reach = answer.start;
  for (const [a, b] of pieces) {
    const from = Math.max(a, reach);
    if (b > from) { covered += b - from; reach = b; }
  }
  const coverage = covered / Math.max(1, answer.end - answer.start);
  const overlapsAnything = bd.topics.some((t) => t.chapters.some((c) => c.startTime < answer.end && c.endTime > answer.start));
  return {
    selected,
    gold,
    coverage,
    precision: selected.length ? selected.filter((s) => gold.includes(s)).length / selected.length : 0,
    // If no chapter overlaps the span at all, fall back to the nearest topic.
    hit: overlapsAnything ? coverage >= 0.5 : selected.includes(gold[0]),
  };
}

// ---------------------------------------------------------------------------
// Reading URLs
// ---------------------------------------------------------------------------

export interface UrlCheck {
  url: string;
  status?: number; // final status after redirects
  finalUrl?: string;
  ok: boolean; // final status is 200
  blocked?: boolean; // 401/403/429: the site likely refuses automated clients, the page may be fine
  error?: string;
  pageTitle?: string;
  snippet?: string; // start of the page text, used as judge evidence
  checkedAt: string;
}

function isPrivateAddress(ip: string): boolean {
  if (ip === '::1' || ip === '::' || /^f[cd]/i.test(ip) || /^fe80/i.test(ip)) return true;
  const v4 = ip.replace(/^::ffff:/i, '');
  const m = v4.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** The URLs come from a model, so never let them reach this machine or its network. */
async function assertPublic(url: URL) {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error(`unsupported protocol ${url.protocol}`);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('private host');
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
  if (addresses.some(isPrivateAddress)) throw new Error('resolves to a private address');
}

function pageText(html: string): { title?: string; text: string } {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&middot;/g, '·').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return { title: title?.replace(/\s+/g, ' ').trim(), text: body };
}

const USER_AGENT = 'Mozilla/5.0 (compatible; notetube-evals/1.0; link check)';

/** A 200 whose page is a bot check ("Just a moment...", "Client Challenge"), not the article. It may work in a browser. */
export function isBotCheck(c: UrlCheck): boolean {
  return /client challenge|just a moment|checking your browser|verify (that )?you are (a )?human|attention required|access denied|enable javascript and cookies|captcha|are you a robot/i
    .test(`${c.pageTitle ?? ''} ${(c.snippet ?? '').slice(0, 300)}`);
}

/** The readings prompt forbids videos; these are links to video pages. */
export function isVideoUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    return /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com)$/.test(host) ||
      (host === 'ted.com' && u.pathname.startsWith('/talks')) ||
      (host.endsWith('khanacademy.org') && /\/v\//.test(u.pathname));
  } catch {
    return false;
  }
}

/** GET the URL, following up to 5 redirects by hand so every hop is checked. Cached per URL. */
export async function checkUrl(rawUrl: string, opts: { refresh?: boolean; fetchImpl?: typeof fetch } = {}): Promise<UrlCheck> {
  const file = cachePath('urls', `${sha256(rawUrl)}.json`);
  const cached = opts.refresh ? undefined : readJson<UrlCheck>(file);
  if (cached) return cached;
  const doFetch = opts.fetchImpl ?? fetch;
  const result: UrlCheck = { url: rawUrl, ok: false, checkedAt: new Date().toISOString() };
  try {
    let url = new URL(rawUrl);
    for (let hop = 0; ; hop++) {
      await assertPublic(url);
      const res = await doFetch(url, {
        redirect: 'manual',
        headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
        signal: AbortSignal.timeout(15_000),
      });
      const location = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && location) {
        if (hop >= 5) throw new Error('too many redirects');
        await res.body?.cancel();
        url = new URL(location, url);
        continue;
      }
      result.status = res.status;
      result.finalUrl = url.toString();
      result.ok = res.status === 200;
      result.blocked = [401, 403, 429].includes(res.status);
      if (result.ok && /html|text/i.test(res.headers.get('content-type') ?? '')) {
        const { title, text } = pageText((await res.text()).slice(0, 600_000));
        result.pageTitle = title?.slice(0, 200);
        result.snippet = text.slice(0, 1_500);
      } else {
        await res.body?.cancel();
      }
      break;
    }
  } catch (e) {
    result.error = errText(e, 160);
  }
  writeJson(file, result);
  return result;
}
