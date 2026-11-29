import { YoutubeTranscript, YoutubeTranscriptNotAvailableLanguageError } from 'youtube-transcript';
import type { VideoDetails, Transcript } from '../types';
import logger from '../../../lib/logger';

export const PLAYLIST_NEEDS_KEY_MESSAGE =
  'Playlists need a Scrape Creators API key (SCRAPE_CREATORS_API_KEY in apps/api/.env). Single videos work without one.';

/**
 * Playlist metadata from Scrape Creators API
 */
export interface PlaylistMetadata {
  title: string;
  description: string;
  channel: string;
  videoCount: number;
  videos: PlaylistVideo[];
}

/**
 * Individual video in playlist
 */
export interface PlaylistVideo {
  videoId: string;
  title: string;
  duration: number; // seconds
}

/**
 * Fetch title, duration and transcript for a video.
 *
 * Tries the free YouTube captions path first. If that fails and
 * SCRAPE_CREATORS_API_KEY is set, falls back to Scrape Creators, which is more
 * reliable. Without a key, the error says how to make transcripts more reliable.
 *
 * @param youtubeVideoId 11-character YouTube video ID
 * @throws Error if no transcript could be fetched
 */
export async function fetchVideoDetails(
  youtubeVideoId: string
): Promise<VideoDetails> {
  try {
    return await fetchVideoDetailsFromYouTube(youtubeVideoId);
  } catch (error) {
    const reason = (error instanceof Error ? error.message : String(error)).replace(/\.$/, '');

    if (!process.env.SCRAPE_CREATORS_API_KEY) {
      throw new Error(
        `The free YouTube captions method couldn't get captions for this video: ${reason}. ` +
        'Adding a SCRAPE_CREATORS_API_KEY in apps/api/.env makes transcripts more reliable.'
      );
    }

    logger.info(`Free YouTube captions failed for ${youtubeVideoId} (${reason}); trying Scrape Creators`);
    return fetchVideoDetailsFromScrapeCreators(youtubeVideoId);
  }
}

/**
 * Fetch title, description, duration and transcript from the Scrape Creators API.
 * Needs SCRAPE_CREATORS_API_KEY.
 *
 * @throws Error if the API fails or the video has no captions
 */
export async function fetchVideoDetailsFromScrapeCreators(
  youtubeVideoId: string
): Promise<VideoDetails> {
  try {
    const headers = { 'x-api-key': process.env.SCRAPE_CREATORS_API_KEY! };
    const videoUrl = `https://www.youtube.com/watch?v=${youtubeVideoId}`;

    // Fetch video metadata and transcript in parallel
    const [metadataResponse, transcriptResponse] = await Promise.all([
      fetch(
        `https://api.scrapecreators.com/v1/youtube/video?url=${videoUrl}`,
        { headers }
      ),
      fetch(
        `https://api.scrapecreators.com/v1/youtube/video/transcript?url=${videoUrl}`,
        { headers }
      )
    ]);

    if (!metadataResponse.ok) {
      throw new Error(
        `Scrape Creators API (metadata) failed with status: ${metadataResponse.status}`
      );
    }

    if (!transcriptResponse.ok) {
      throw new Error(
        `Scrape Creators API (transcript) failed with status: ${transcriptResponse.status}`
      );
    }

    const [metadataData, transcriptData] = await Promise.all([
      metadataResponse.json(),
      transcriptResponse.json()
    ]);

    // Validate required fields
    if (!metadataData.title) {
      throw new Error('Video title not found');
    }

    // Check if transcript exists
    if (!transcriptData.transcript || !Array.isArray(transcriptData.transcript)) {
      throw new Error(
        'Video has no captions available. Please choose a video with captions enabled.'
      );
    }

    if (transcriptData.transcript.length === 0) {
      throw new Error('Video transcript is empty');
    }

    // Parse transcript — the dedicated endpoint returns startMs/endMs as strings
    const transcript: Transcript[] = transcriptData.transcript.map(
      (segment: { text: string; startMs: string; endMs: string }) => ({
        text: segment.text,
        startMs: Number(segment.startMs),
        endMs: Number(segment.endMs)
      })
    );

    // Calculate total duration from transcript (convert from milliseconds to seconds)
    const lastSegment = transcript[transcript.length - 1];
    const totalDurationSeconds = Math.round(lastSegment.endMs / 1000);

    return {
      title: metadataData.title,
      description: metadataData.description || '',
      duration: totalDurationSeconds,
      channel: metadataData.channel?.title || 'Unknown',
      transcript,
      source: 'scrape-creators',
      captionLanguage: typeof transcriptData.language === 'string' ? transcriptData.language : undefined
    };
  } catch (error) {
    console.error('Error fetching video details:', error);

    // Preserve the error message if it's a known error
    if (error instanceof Error) {
      throw error;
    }

    throw new Error(
      'Failed to fetch video details from Scrape Creators API. Please try again.'
    );
  }
}

/**
 * Normalize youtube-transcript segments to our millisecond-based Transcript.
 * The library returns milliseconds for YouTube's srv3 caption format but
 * seconds (with decimals) for the classic format, so detect the unit.
 */
export function normalizeTranscriptSegments(
  segments: { text: string; offset: number; duration: number }[]
): Transcript[] {
  const inMilliseconds = segments.every((s) => Number.isInteger(s.offset) && Number.isInteger(s.duration));
  const toMs = (v: number) => Math.round(inMilliseconds ? v : v * 1000);
  return segments
    .map((s) => ({
      text: decodeEntities(s.text).replace(/\s+/g, ' ').trim(),
      startMs: toMs(s.offset),
      endMs: toMs(s.offset + s.duration),
    }))
    .filter((s) => s.text.length > 0);
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

/**
 * Fetch caption segments, preferring English. Without a language,
 * youtube-transcript returns the video's first caption track, which is often a
 * translation (TED-Ed videos list Arabic first). Falls back to the first track
 * only when the video has no English captions.
 */
const ENGLISH_CAPTION_CODES = ['en', 'en-US', 'en-GB'];

async function fetchCaptionSegments(youtubeVideoId: string) {
  for (const lang of ENGLISH_CAPTION_CODES) {
    try {
      return await YoutubeTranscript.fetchTranscript(youtubeVideoId, { lang });
    } catch (error) {
      if (!(error instanceof YoutubeTranscriptNotAvailableLanguageError)) throw error;
    }
  }
  return YoutubeTranscript.fetchTranscript(youtubeVideoId);
}

/**
 * Free path, tried first for every video: transcript from YouTube's caption
 * tracks (youtube-transcript) and title/channel from YouTube's public oEmbed
 * endpoint. No video description is available this way.
 */
export async function fetchVideoDetailsFromYouTube(youtubeVideoId: string): Promise<VideoDetails> {
  const videoUrl = `https://www.youtube.com/watch?v=${youtubeVideoId}`;

  const [segments, oembed] = await Promise.all([
    fetchCaptionSegments(youtubeVideoId).catch((error: Error) => {
      // youtube-transcript prefixes every message with "[YoutubeTranscript] 🚨 "
      throw new Error(error.message.replace(/^\[YoutubeTranscript\]\s*🚨\s*/u, ''));
    }),
    fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ title?: string; author_name?: string }>) : null))
      .catch(() => null),
  ]);

  const transcript = normalizeTranscriptSegments(segments);
  if (transcript.length === 0) {
    throw new Error('Video transcript is empty');
  }
  if (!oembed?.title) {
    throw new Error('Video title not found');
  }

  return {
    title: oembed.title,
    description: '',
    duration: Math.round(transcript[transcript.length - 1].endMs / 1000),
    channel: oembed.author_name || 'Unknown',
    transcript,
    source: 'youtube-captions',
    captionLanguage: segments[0]?.lang,
  };
}

/**
 * Fetch playlist details from Scrape Creators API
 * Returns playlist metadata with all video IDs
 *
 * @param playlistId - YouTube playlist ID
 * @returns Playlist metadata with video list
 * @throws Error if API request fails or playlist not found
 */
export async function fetchPlaylistDetails(playlistId: string): Promise<PlaylistMetadata> {
  const apiKey = process.env.SCRAPE_CREATORS_API_KEY;

  if (!apiKey) {
    throw new Error(PLAYLIST_NEEDS_KEY_MESSAGE);
  }

  try {
    const response = await fetch(
      `https://api.scrapecreators.com/v1/youtube/playlist?playlist_id=${playlistId}`,
      {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Playlist not found or is private');
      }
      if (response.status === 401) {
        throw new Error('Invalid API key');
      }
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later');
      }
      throw new Error(`Failed to fetch playlist: ${response.statusText}`);
    }

    const data = await response.json();

    // Transform API response to our format
    return {
      title: data.title || 'Untitled Playlist',
      description: data.description || '',
      channel: data.owner?.name || 'Unknown',
      videoCount: data.totalVideos || data.videos?.length || 0,
      videos: (data.videos || []).map((video: any) => ({
        videoId: video.id,
        title: video.title,
        duration: video.lengthSeconds || 0,
      })),
    };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to fetch playlist details');
  }
}
