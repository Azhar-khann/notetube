import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { getVideoWithMetadata } from '../../routes/videos/db';

/**
 * Middleware to block requests for unprocessed videos.
 * Returns 422 if video is not yet processed, 404 if not found.
 *
 * Expects `videoId` in req.params (e.g. /videos/:videoId/quiz).
 */
export async function requireProcessedVideo(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { videoId } = req.params;

    if (!videoId) {
      res.status(400).json({ error: 'Missing videoId parameter' });
      return;
    }

    const video = await getVideoWithMetadata(videoId, req.user!.id);

    if (!video) {
      res.status(404).json({
        error: 'Video not found',
        message: 'The requested video does not exist or you do not have access to it'
      });
      return;
    }

    if (video.status !== 'processed') {
      res.status(422).json({
        error: 'Video not processed',
        message: 'This video has not been processed yet. Please wait for processing to complete.',
        processing: video.status === 'processing'
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Error in requireProcessedVideo middleware:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
