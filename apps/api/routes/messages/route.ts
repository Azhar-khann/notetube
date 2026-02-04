import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import { sendMessageSchema, getMessagesQuerySchema } from './types';
import {
  getMessagesByVideo,
  createMessage,
  verifyVideoOwnership,
  getRecentMessages
} from './db';
import { getVideoWithMetadata } from '../videos/db';
import { selectRelevantTopics, streamChatResponse } from './services/generateResponse';

const router = Router();

// Apply authentication middleware to all routes
router.use(requireAuth as any);

/**
 * GET /videos/:videoId/messages?lastId={messageId}
 * Get message history for a video with cursor-based pagination
 */
router.get(
  '/videos/:videoId/messages',
  tryCatchWrapper(async (req: AuthRequest, res: Response) => {
    const { videoId } = req.params;
    const userId = req.user!.id;

    // Validate query params
    const query = getMessagesQuerySchema.parse(req.query);

    // Verify video ownership
    const hasAccess = await verifyVideoOwnership(videoId, userId);
    if (!hasAccess) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Fetch messages
    const messages = await getMessagesByVideo(videoId, userId, query.lastId);

    return res.json(messages);
  })
);

/**
 * POST /videos/:videoId/messages
 * Send a message and get streaming AI response
 */
router.post(
  '/videos/:videoId/messages',
  tryCatchWrapper(async (req: AuthRequest, res: Response) => {
    const { videoId } = req.params;
    const userId = req.user!.id;

    // Validate request body
    const { message, isUserMessage } = sendMessageSchema.parse(req.body);

    // Verify video ownership and get video data
    const video = await getVideoWithMetadata(videoId, userId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Check if video has been processed
    if (!video.breakdown) {
      return res.status(400).json({
        error: 'Video not processed yet',
        message: 'This video has not been processed yet. Please wait for processing to complete.'
      });
    }

    // Only accept user messages
    if (!isUserMessage) {
      return res.status(400).json({ error: 'Only user messages can be sent' });
    }

    // 1. Fetch recent conversation history (last 10 messages)
    const conversationHistory = await getRecentMessages(videoId, userId, 10);

    // 2. STAGE 1: Topic Selection
    const selectedTopicIndices = await selectRelevantTopics(
      message,
      conversationHistory,
      video.breakdown
    );

    logger.info(`Selected ${selectedTopicIndices.length} topics for message "${message.substring(0, 50)}..."`);

    // 3. Setup SSE streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      // 4. STAGE 2: Stream response
      let fullResponse = '';
      const responseGenerator = streamChatResponse(
        message,
        conversationHistory,
        video.breakdown,
        selectedTopicIndices
      );

      for await (const chunk of responseGenerator) {
        fullResponse += chunk;
        // Send chunk in SSE format
        res.write(`data: ${JSON.stringify({ message: chunk })}\n\n`);
      }

      // 5. Save both messages to database (only on success)
      await createMessage(videoId, message, true);  // User message
      await createMessage(videoId, fullResponse, false);  // AI response

      // End SSE stream
      res.end();
    } catch (error) {
      logger.error('Error generating response:', error);
      // Send error in SSE format if headers already sent
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to generate response' });
      } else {
        res.write(`data: ${JSON.stringify({ error: 'An error occurred' })}\n\n`);
        res.end();
      }
    }
  })
);

export default router;
