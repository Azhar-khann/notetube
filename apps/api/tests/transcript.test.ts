import { afterEach, describe, expect, it, vi } from 'vitest';
import { YoutubeTranscript, YoutubeTranscriptNotAvailableLanguageError } from 'youtube-transcript';
import { fetchVideoDetailsFromYouTube, normalizeTranscriptSegments } from '../routes/videos/services/fetchDetails';

describe('normalizeTranscriptSegments', () => {
  it('keeps srv3 millisecond values', () => {
    expect(normalizeTranscriptSegments([{ text: 'hi', offset: 1200, duration: 800 }]))
      .toEqual([{ text: 'hi', startMs: 1200, endMs: 2000 }]);
  });

  it('converts classic second values and decodes entities', () => {
    expect(normalizeTranscriptSegments([{ text: 'it&#39;s &amp; that', offset: 1.5, duration: 2.25 }]))
      .toEqual([{ text: "it's & that", startMs: 1500, endMs: 3750 }]);
  });

  it('drops empty segments', () => {
    expect(normalizeTranscriptSegments([{ text: '  ', offset: 0, duration: 1000 }])).toEqual([]);
  });
});

describe('fetchVideoDetailsFromYouTube caption language', () => {
  const tracks: Record<string, { text: string; offset: number; duration: number; lang: string }[]> = {
    ar: [{ text: 'مرحبا', offset: 0, duration: 1000, lang: 'ar' }],
    'en-GB': [{ text: 'hello', offset: 0, duration: 1000, lang: 'en-GB' }],
  };

  /** Mimic youtube-transcript: no lang = first track; unknown lang = NotAvailableLanguage error. */
  function mockTracks(order: string[]) {
    vi.spyOn(YoutubeTranscript, 'fetchTranscript').mockImplementation(async (id, config) => {
      if (!config?.lang) return tracks[order[0]];
      if (!order.includes(config.lang)) throw new YoutubeTranscriptNotAvailableLanguageError(config.lang, order, id);
      return tracks[config.lang];
    });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ title: 'T', author_name: 'C' }))));
  }

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('prefers an English track over a translation listed first', async () => {
    mockTracks(['ar', 'en-GB']);
    const details = await fetchVideoDetailsFromYouTube('abcdefghijk');
    expect(details.transcript.map((s) => s.text)).toEqual(['hello']);
  });

  it('falls back to the first track when there is no English', async () => {
    mockTracks(['ar']);
    const details = await fetchVideoDetailsFromYouTube('abcdefghijk');
    expect(details.transcript.map((s) => s.text)).toEqual(['مرحبا']);
  });
});
