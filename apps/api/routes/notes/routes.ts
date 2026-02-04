import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import { getVideoData, getNotes, saveNotes } from './db';
import { saveNotesSchema, NotesResponse, SaveNotesResponse } from './types';

const router = Router();

// Apply authentication to all routes
router.use(requireAuth as any);

/**
 * GET /videos/:videoId/notes
 * Fetch notes for a video
 *
 * Returns note (null if none exists) along with video metadata
 */
router.get(
  '/videos/:videoId/notes',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;

    // Verify video exists and belongs to user
    const videoData = await getVideoData(videoId, req.user!.id);

    if (!videoData) {
      return res.status(404).json({
        error: 'Video not found',
        message: 'The specified video does not exist or you do not have access to it.'
      });
    }

    // Get notes (may be null if none exist)
    const note = await getNotes(videoId, req.user!.id);

    const response: NotesResponse = {
      note,
      videoId: videoData.id,
      youtubeVideoId: videoData.youtube_video_id
    };

    return res.json(response);
  })
);

/**
 * PUT /videos/:videoId/notes
 * Save/update notes for a video (auto-save)
 *
 * Request body: { content: any, contentHtml?: string }
 * Response: { note: Note, message: string }
 */
router.put(
  '/videos/:videoId/notes',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;
    const { content, contentHtml } = saveNotesSchema.parse(req.body);

    // Verify video exists and belongs to user
    const videoData = await getVideoData(videoId, req.user!.id);

    if (!videoData) {
      return res.status(404).json({
        error: 'Video not found',
        message: 'The specified video does not exist or you do not have access to it.'
      });
    }

    // Save notes (UPSERT - creates or updates)
    const note = await saveNotes(videoId, req.user!.id, content, contentHtml);

    logger.info(`[PUT /notes] Notes saved for video: ${videoId}`);

    const response: SaveNotesResponse = {
      note,
      message: 'Notes saved successfully'
    };

    return res.json(response);
  })
);

export default router;
