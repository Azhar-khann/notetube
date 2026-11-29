/** Small helpers shared by the eval harness. No network, no LLM calls. */
import { createHash } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import type { Transcript } from '../routes/videos/types';

export interface EvalVideo {
  index: number;
  id: string;
  url: string;
  title: string;
  channel: string;
  approxDurationSec: number;
  tags: string[];
}

export const VIDEOS: EvalVideo[] = JSON.parse(readFileSync(join(__dirname, 'videos.json'), 'utf8'));

/** Everything derived from the creators' content lives here, and it is gitignored. EVAL_CACHE_DIR is for tests. */
export const cachePath = (...parts: string[]) => join(process.env.EVAL_CACHE_DIR || join(__dirname, '.cache'), ...parts);

export function readJson<T>(file: string): T | undefined {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : undefined;
}

export function writeJson(file: string, value: unknown) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2));
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** JSON with sorted object keys, so equal values always hash the same. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v
  );
}

/** Model names become directory names. */
export const safeName = (s: string) => s.replace(/[^A-Za-z0-9._-]/g, '_');

/** Never let a credential reach a report or a log. */
export const scrub = (s: string) =>
  s.replace(/\b(sk-[A-Za-z0-9_*-]{6,}|(?:pk|sk)_(?:test|live)_[A-Za-z0-9]+|lsv2_[A-Za-z0-9_]+|whsec_[A-Za-z0-9+/=]+)/g, '[redacted]');

export const errText = (e: unknown, max = 300) =>
  scrub(String((e as Error)?.message ?? e)).replace(/\s+/g, ' ').trim().slice(0, max);

export const clip = (s: string, n: number) => {
  const flat = s.replace(/\s+/g, ' ').trim();
  return flat.length <= n ? flat : flat.slice(0, n - 1).trimEnd() + '…';
};

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Transcript text with [m:ss] timestamps, like the app sends the models. */
export function formatSegments(segments: Transcript[]): string {
  return segments.map((s) => `[${formatTime(s.startMs / 1000)}] ${s.text}`).join('\n');
}

/**
 * Transcript text for a time range, capped at `maxChars`. When the range is too
 * long, keeps its start and its end, so the evidence still covers both edges.
 */
export function transcriptRange(segments: Transcript[], startSec: number, endSec: number, maxChars = 40_000): string {
  const text = formatSegments(segments.filter((s) => s.startMs < endSec * 1000 && s.endMs > startSec * 1000));
  if (text.length <= maxChars) return text;
  const half = Math.floor(maxChars / 2);
  return `${text.slice(0, half)}\n[… ${text.length - maxChars} characters omitted …]\n${text.slice(-half)}`;
}

/** Deterministic PRNG (mulberry32), seeded from a string. */
export function seededRandom(seed: string): () => number {
  let a = parseInt(sha256(seed).slice(0, 8), 16);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Run `fn` over `items` with at most `limit` in flight; keeps input order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : NaN);
export function percentile(xs: number[], p: number): number {
  if (!xs.length) return NaN;
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))];
}
