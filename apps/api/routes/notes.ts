import { Router } from "express";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";
import { getVideoById, saveNotes, getNotesByVideo, updateNotes } from "../lib/db";
import { generateCompleteNotes } from "../services/generateNotes";

// Use mergeParams to access parent router params
const router = Router({ mergeParams: true });

// GET route to fetch notes
router.get("/", tryCatchWrapper(async (req, res) => {
    const { userId } = getAuth(req) as { userId: string };
    const { collectionId, videoId } = req.params;

    const notes = await getNotesByVideo(userId, collectionId, videoId);

    
    if (!notes?.rows?.[0]) {
        return res.status(404).json({ error: 'Notes not found' });
    }

    return res.json(notes.rows[0].text);
}));

// POST route to generate and save notes
router.post("/", tryCatchWrapper(async (req, res) => {
    const { userId } = getAuth(req) as { userId: string };
    const { collectionId, videoId } = req.params;

    // Verify video belongs to user
    const videoResult = await getVideoById(videoId, collectionId, userId);
    if (!videoResult?.rows?.[0]) {
        return res.status(404).json({ error: 'Video not found or access denied' });
    }

    // Generate notes using the video's YouTube ID
    const { youtube_video_id } = videoResult.rows[0];
    const generatedNotes = await generateCompleteNotes(youtube_video_id);

    // Save notes to database
    const savedNotes = await saveNotes(videoId, generatedNotes);

    return res.json(savedNotes.rows[0].text);
}));

// PUT route to regenerate notes
router.put("/", tryCatchWrapper(async (req, res) => {
    const { userId } = getAuth(req) as { userId: string };
    const { collectionId, videoId } = req.params;

    // Verify video belongs to user
    const videoResult = await getVideoById(videoId, collectionId, userId);
    if (!videoResult?.rows?.[0]) {
        return res.status(404).json({ error: 'Video not found or access denied' });
    }
    
    // Generate new notes using the video's YouTube ID
    const { youtube_video_id } = videoResult.rows[0];
    const regeneratedNotes = await generateCompleteNotes(youtube_video_id);

    const updatedNotes = await updateNotes(videoId, regeneratedNotes);

    return res.json(updatedNotes.rows[0].text);
}));

export default router;