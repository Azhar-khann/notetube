import { Router } from "express";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";
import { getKeypointsByVideo, saveKeypoints, getVideoById } from "../lib/db";
import { generateKeypoints } from "../services/generateKeypoints";
import { fetchTranscriptAsString } from "../lib/utils";

// Use mergeParams to access parent route params
const router = Router({ mergeParams: true });

// GET keypoints for a video
router.get('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params; // from parent router
  
  const result = await getKeypointsByVideo(userId, collectionId, videoId);

  if (!result.rows[0]) {
    const video = await getVideoById(videoId, collectionId, userId);
    
    if (!video?.rows[0]) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    const { youtube_video_id } = video.rows[0];
    return res.json({ youtubeVideoId: youtube_video_id, keypoints: [] });
  }

  const { youtube_video_id, keypoints } = result.rows[0];
  return res.json({ youtubeVideoId: youtube_video_id, keypoints });
}));

// Generate and save keypoints for a video
router.post('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params; // from parent router
  
  // Verify video exists and belongs to user
  const videoResult = await getVideoById(videoId, collectionId, userId);
  
  if (!videoResult?.rows[0]) {
    return res.status(404).json({ error: 'Video not found or access denied' });
  }
  
  // Extract both id and youtube_video_id
  const { id, youtube_video_id } = videoResult.rows[0];

  // Fetch the transcript as a single string
  const fullTranscript = await fetchTranscriptAsString(youtube_video_id);

  // Generate keypoints
  const keypoints = await generateKeypoints(fullTranscript);

  // Save keypoints for this video
  await saveKeypoints(id, keypoints);

  // Return keypoints
  return res.status(201).json({ youtubeVideoId: youtube_video_id, keypoints });
}));

export default router;