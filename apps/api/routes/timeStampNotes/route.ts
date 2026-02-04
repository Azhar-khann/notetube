import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import {
  createTimestampNoteSchema,
  updateTimestampNoteSchema,
} from './types';
import {
  getTimestampNotesByVideo,
  createTimestampNote,
  updateTimestampNote,
  deleteTimestampNote,
} from './db';

const router = Router();

// Apply authentication middleware to all routes
router.use(requireAuth as any);

// GET /videos/:videoId/timestamp-notes - Fetch all notes for a video
router.get(
  '/videos/:videoId/timestamp-notes',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;
    const userId = req.user!.id;

    const notes = await getTimestampNotesByVideo(videoId, userId);
    return res.status(200).json(notes);
  })
);

// POST /videos/:videoId/timestamp-notes - Create a new note
router.post(
  '/videos/:videoId/timestamp-notes',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;
    const userId = req.user!.id;

    // Validate request body
    const validated = createTimestampNoteSchema.parse(req.body);
    const { timestamp, note } = validated;

    try {
      const createdNote = await createTimestampNote(
        videoId,
        userId,
        timestamp,
        note
      );
      return res.status(201).json(createdNote);
    } catch (error) {
      if (error instanceof Error && error.message === 'Video not found or unauthorized') {
        return res.status(404).json({ error: 'Video not found' });
      }
      throw error;
    }
  })
);

// PATCH /timestamp-notes/:noteId - Update a note
router.patch(
  '/timestamp-notes/:noteId',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { noteId } = req.params;
    const userId = req.user!.id;

    // Validate request body
    const validated = updateTimestampNoteSchema.parse(req.body);
    const { note } = validated;

    const updated = await updateTimestampNote(noteId, userId, note);

    if (!updated) {
      return res.status(404).json({ error: 'Note not found' });
    }

    return res.status(200).json({ message: 'Note updated successfully' });
  })
);

// DELETE /timestamp-notes/:noteId - Delete a note
router.delete(
  '/timestamp-notes/:noteId',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { noteId } = req.params;
    const userId = req.user!.id;

    const deleted = await deleteTimestampNote(noteId, userId);

    if (!deleted) {
      return res.status(404).json({ error: 'Note not found' });
    }

    return res.status(204).send();
  })
);

export default router;
