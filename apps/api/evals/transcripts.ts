/**
 * Fetch each video's transcript once, through the app's normal path
 * (fetchVideoDetails: free YouTube captions first, Scrape Creators as the
 * fallback), and cache it so every model and every re-run sees the same input.
 */
import { fetchVideoDetails } from '../routes/videos/services/fetchDetails';
import type { VideoDetails } from '../routes/videos/types';
import { cachePath, errText, formatSegments, readJson, writeJson, type EvalVideo } from './util';

export interface CachedTranscript {
  videoId: string;
  fetchedAt: string;
  details: VideoDetails;
}

export interface ValidationRow {
  index: number;
  videoId: string;
  listedTitle: string;
  ok: boolean;
  error?: string;
  appTitle?: string;
  appChannel?: string;
  titleMatches?: boolean;
  durationSec?: number;
  listedDurationSec: number;
  durationDiffPct?: number;
  segments?: number;
  wordsPerMinute?: number;
  source?: string;
  captionLanguage?: string;
  englishScore?: number; // share of common English words, 0-1
  transcriptChars?: number;
  usable?: boolean;
  notes: string[];
}

const transcriptFile = (videoId: string) => cachePath('transcripts', `${videoId}.json`);

export function cachedTranscript(videoId: string): VideoDetails | undefined {
  return readJson<CachedTranscript>(transcriptFile(videoId))?.details;
}

/** Cached transcript, fetching it the app's way if it isn't cached yet. */
export async function loadTranscript(video: EvalVideo, opts: { refetch?: boolean } = {}): Promise<VideoDetails> {
  const cached = opts.refetch ? undefined : cachedTranscript(video.id);
  if (cached) return cached;
  const details = await fetchVideoDetails(video.id);
  writeJson(transcriptFile(video.id), { videoId: video.id, fetchedAt: new Date().toISOString(), details } satisfies CachedTranscript);
  return details;
}

const ENGLISH = new Set(
  'the and of to a in is that it you this for we on with as are be have was so what can but not they if at or do by from about one there all an which just your like our its my when how more these then into because some get there'.split(' ')
);

/** Rough check that captions are English: common English words make up a large share of any English text. */
export function englishScore(text: string): number {
  const words = text.toLowerCase().match(/[a-z']+/g)?.slice(0, 3000) ?? [];
  const all = text.split(/\s+/).filter(Boolean).slice(0, 3000).length;
  return all === 0 ? 0 : words.filter((w) => ENGLISH.has(w)).length / all;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w.length > 2);

/** Most of the listed title's words appear in the title YouTube reports. */
function titlesMatch(listed: string, actual: string): boolean {
  const want = norm(listed);
  const have = new Set(norm(actual));
  return want.length === 0 || want.filter((w) => have.has(w)).length / want.length >= 0.6;
}

export async function validateVideo(video: EvalVideo, opts: { refetch?: boolean } = {}): Promise<ValidationRow> {
  const row: ValidationRow = { index: video.index, videoId: video.id, listedTitle: video.title, listedDurationSec: video.approxDurationSec, ok: false, notes: [] };
  let details: VideoDetails;
  try {
    details = await loadTranscript(video, opts);
  } catch (e) {
    row.error = errText(e);
    return row;
  }
  const text = details.transcript.map((s) => s.text).join(' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  Object.assign(row, {
    ok: true,
    appTitle: details.title,
    appChannel: details.channel,
    titleMatches: titlesMatch(video.title, details.title),
    durationSec: details.duration,
    durationDiffPct: (100 * (details.duration - video.approxDurationSec)) / video.approxDurationSec,
    segments: details.transcript.length,
    wordsPerMinute: details.duration > 0 ? words / (details.duration / 60) : 0,
    source: details.source ?? 'unknown',
    captionLanguage: details.captionLanguage,
    englishScore: englishScore(text),
    transcriptChars: formatSegments(details.transcript).length,
  });
  if (!row.titleMatches) row.notes.push(`title differs: "${details.title}"`);
  if (Math.abs(row.durationDiffPct!) > 5) row.notes.push(`duration ${row.durationDiffPct! > 0 ? '+' : ''}${row.durationDiffPct!.toFixed(0)}% vs listed`);
  if (row.englishScore! < 0.25) row.notes.push('captions may not be English');
  if (row.captionLanguage && !/^en\b/i.test(row.captionLanguage)) row.notes.push(`caption language ${row.captionLanguage}`);
  if (row.wordsPerMinute! < 60) row.notes.push(`sparse captions (${row.wordsPerMinute!.toFixed(0)} words/min)`);
  row.usable = row.englishScore! >= 0.25 && row.wordsPerMinute! >= 60 && (!row.captionLanguage || /^en\b/i.test(row.captionLanguage));
  return row;
}
