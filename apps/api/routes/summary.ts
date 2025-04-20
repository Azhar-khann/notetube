import { Router } from "express";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";
import { getVideoById, getSummaryByVideo, saveSummary, updateSummary } from "../lib/db";
import { generateSummary } from "../services/generateSummary";

// Use mergeParams to access parent router params
const router = Router({ mergeParams: true });

// GET route to fetch summary
router.get("/", tryCatchWrapper(async (req, res) => {
    const { userId } = getAuth(req) as { userId: string };
    const { collectionId, videoId } = req.params;

    const summary = await getSummaryByVideo(userId, collectionId, videoId);
    
    if (!summary?.rows?.[0]) {
        return res.status(404).json({ error: 'Summary not found' });
    }

    return res.json(summary.rows[0].text);  
}));

// POST route to generate and save summary
router.post("/", tryCatchWrapper(async (req, res) => {
    const { userId } = getAuth(req) as { userId: string };
    const { collectionId, videoId } = req.params;

    // Verify video belongs to user
    const videoResult = await getVideoById(videoId, collectionId, userId);
    if (!videoResult?.rows?.[0]) {
        return res.status(404).json({ error: 'Video not found or access denied' });
    }

    // Generate summary using the video's YouTube ID
    const { youtube_video_id } = videoResult.rows[0];
    const generatedSummary = await generateSummary(youtube_video_id);

    // Save summary to database
    const savedSummary = await saveSummary(videoId, generatedSummary);

    return res.json(savedSummary.rows[0].text);  
}));

// PUT route to regenerate summary
router.put("/", tryCatchWrapper(async (req, res) => {
    const { userId } = getAuth(req) as { userId: string };
    const { collectionId, videoId } = req.params;

    // Verify video belongs to user
    const videoResult = await getVideoById(videoId, collectionId, userId);
    if (!videoResult?.rows?.[0]) {
        return res.status(404).json({ error: 'Video not found or access denied' });
    }

    // Generate new summary using the video's YouTube ID
    const { youtube_video_id } = videoResult.rows[0];
    const regeneratedSummary = await generateSummary(youtube_video_id);

    // Update summary in database
    const updatedSummary = await updateSummary(videoId, regeneratedSummary);
    
    return res.json(updatedSummary.rows[0].text);
}));

export default router; 