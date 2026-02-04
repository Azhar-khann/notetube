import type { VideoDetails, Transcript } from '../types';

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
 * Fetch complete video details from Scrape Creators API
 * Includes title, description, duration, and transcript
 *
 * @param youtubeVideoId 11-character YouTube video ID
 * @returns VideoDetails with all metadata and transcript
 * @throws Error if API fails or video has no captions
 */
export async function fetchVideoDetails(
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
      transcript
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
    throw new Error('SCRAPE_CREATORS_API_KEY is not configured');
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
