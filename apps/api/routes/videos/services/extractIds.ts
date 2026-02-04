/**
 * Extract YouTube video ID from various URL formats
 * Supports:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 *
 * @param url YouTube video URL
 * @returns 11-character video ID or null if invalid
 */
export function extractYoutubeId(url: string): string | null {
  try {
    const urlObj = new URL(url);

    // Pattern 1: youtube.com/watch?v=VIDEO_ID
    if (
      (urlObj.hostname === 'www.youtube.com' ||
        urlObj.hostname === 'youtube.com' ||
        urlObj.hostname === 'm.youtube.com') &&
      urlObj.pathname === '/watch'
    ) {
      const videoId = urlObj.searchParams.get('v');
      if (videoId && videoId.length === 11) {
        return videoId;
      }
    }

    // Pattern 2: youtu.be/VIDEO_ID
    if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.slice(1); // Remove leading slash
      if (videoId.length === 11) {
        return videoId;
      }
    }

    // Pattern 3: youtube.com/embed/VIDEO_ID
    if (
      (urlObj.hostname === 'www.youtube.com' ||
        urlObj.hostname === 'youtube.com') &&
      urlObj.pathname.startsWith('/embed/')
    ) {
      const videoId = urlObj.pathname.slice(7); // Remove '/embed/'
      if (videoId.length === 11) {
        return videoId;
      }
    }

    return null;
  } catch (error) {
    // Invalid URL
    return null;
  }
}

/**
 * Extract YouTube playlist ID from various YouTube URL formats
 *
 * Supported formats:
 * - https://www.youtube.com/playlist?list=PLxxx...
 * - https://youtube.com/playlist?list=PLxxx...
 * - https://www.youtube.com/watch?v=xxx&list=PLxxx...
 *
 * @param url - YouTube playlist URL
 * @returns Playlist ID or null if invalid
 */
export function extractPlaylistId(url: string): string | null {
  try {
    const urlObj = new URL(url);

    // Check if it's a YouTube domain
    if (!urlObj.hostname.includes('youtube.com')) {
      return null;
    }

    // Extract list parameter from query string
    const listParam = urlObj.searchParams.get('list');

    if (!listParam) {
      return null;
    }

    // Validate playlist ID format (typically starts with PL, UU, or FL)
    const playlistIdRegex = /^[A-Za-z0-9_-]+$/;
    if (!playlistIdRegex.test(listParam)) {
      return null;
    }

    return listParam;
  } catch (error) {
    // Invalid URL
    return null;
  }
}
