import { afterEach, describe, expect, it, vi } from 'vitest';
import { YoutubeTranscript, YoutubeTranscriptDisabledError, YoutubeTranscriptNotAvailableLanguageError } from 'youtube-transcript';
import {
  PLAYLIST_NEEDS_KEY_MESSAGE,
  fetchPlaylistDetails,
  fetchVideoDetails,
  fetchVideoDetailsFromYouTube,
  normalizeTranscriptSegments,
} from '../routes/videos/services/fetchDetails';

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
    expect(details).toMatchObject({ source: 'youtube-captions', captionLanguage: 'en-GB' });
  });

  it('falls back to the first track when there is no English', async () => {
    mockTracks(['ar']);
    const details = await fetchVideoDetailsFromYouTube('abcdefghijk');
    expect(details.transcript.map((s) => s.text)).toEqual(['مرحبا']);
  });
});

describe('fetchVideoDetails source order', () => {
  const VIDEO = 'abcdefghijk';

  /** Answer oEmbed and Scrape Creators requests; returns the URLs that were fetched. */
  function stubFetch() {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
      const url = String(input);
      urls.push(url);
      if (url.includes('youtube.com/oembed')) return new Response(JSON.stringify({ title: 'Free title', author_name: 'C' }));
      if (url.includes('/video/transcript')) {
        return new Response(JSON.stringify({ transcript: [{ text: 'paid', startMs: '0', endMs: '2000' }] }));
      }
      if (url.includes('scrapecreators.com')) {
        return new Response(JSON.stringify({ title: 'Paid title', description: 'From Scrape Creators', channel: { title: 'C' } }));
      }
      throw new Error(`unexpected fetch ${url}`);
    }));
    return urls;
  }

  const captionsWork = () =>
    vi.spyOn(YoutubeTranscript, 'fetchTranscript').mockResolvedValue([{ text: 'free', offset: 0, duration: 1000, lang: 'en' }]);
  const captionsDisabled = () =>
    vi.spyOn(YoutubeTranscript, 'fetchTranscript').mockRejectedValue(new YoutubeTranscriptDisabledError(VIDEO));

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('uses the free captions even when a Scrape Creators key is set', async () => {
    vi.stubEnv('SCRAPE_CREATORS_API_KEY', 'test-key');
    captionsWork();
    const urls = stubFetch();

    const details = await fetchVideoDetails(VIDEO);

    expect(details).toMatchObject({ title: 'Free title', source: 'youtube-captions', captionLanguage: 'en' });
    expect(urls.some((u) => u.includes('scrapecreators.com'))).toBe(false);
  });

  it('falls back to Scrape Creators when the free captions fail and a key is set', async () => {
    vi.stubEnv('SCRAPE_CREATORS_API_KEY', 'test-key');
    captionsDisabled();
    stubFetch();

    const details = await fetchVideoDetails(VIDEO);

    expect(details).toMatchObject({ title: 'Paid title', description: 'From Scrape Creators', source: 'scrape-creators' });
    expect(details.transcript.map((s) => s.text)).toEqual(['paid']);
  });

  it('explains the failure and the fix when the free captions fail and there is no key', async () => {
    vi.stubEnv('SCRAPE_CREATORS_API_KEY', '');
    captionsDisabled();
    stubFetch();

    await expect(fetchVideoDetails(VIDEO)).rejects.toThrow(
      "The free YouTube captions method couldn't get captions for this video: Transcript is disabled on this video (abcdefghijk). " +
      'Adding a SCRAPE_CREATORS_API_KEY in apps/api/.env makes transcripts more reliable.'
    );
  });

  it('says playlists need a key', async () => {
    vi.stubEnv('SCRAPE_CREATORS_API_KEY', '');
    await expect(fetchPlaylistDetails('PL123')).rejects.toThrow(PLAYLIST_NEEDS_KEY_MESSAGE);
  });
});
