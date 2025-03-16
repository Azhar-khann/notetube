import { Router, Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { getVideoById, getVideosByFolder, createVideo, updateVideo, deleteVideo, getUserById } from "../lib/db";
import { tryCatchWrapper } from "../lib/utils";
import { vectorizeYoutubeVideo } from "../services/vectorizeYoutubeVideo";

const router = Router({ mergeParams: true }); // Important: mergeParams gives access to parent router params


const checkVideoLimit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = getAuth(req) as { userId: string };
    
    // Get user info to check subscription status
    const user = await getUserById(userId);
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    const { subscription, status, videocount } = user;
    
    // Validate video creation based on subscription rules
    if (subscription === 'free' && videocount >= 2) {
      res.status(403).json({
        error: 'Free users can only create 2 videos. Please upgrade to Pro for unlimited videos.'
      });
      return;
    }
    
    if (subscription === 'pro' && videocount >= 2 && status === 'inactive') {
      res.status(403).json({
        error: 'You have reached your video limit. Please reactivate your Pro subscription.'
      });
      return;
    }
    
    // If validation passes, proceed to route handler
    next();
  } catch (error) {
    next(error);
  }
};




// GET all videos in a folder
router.get('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId } = req.params; // folderId comes from parent router
  
  const videos = await getVideosByFolder(folderId, userId);
  return res.json(videos?.rows || []);
}));



// GET a specific video
router.get('/:videoId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId, videoId } = req.params;
  
  const video = await getVideoById(videoId, folderId, userId);
  
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }
  
  return res.json(video.rows[0]);
}));



// CREATE a new video
router.post('/', checkVideoLimit, tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId } = req.params;
  const { title, description, youtubeVideoId } = req.body;
  
  const video = await createVideo(userId, folderId, title, description, youtubeVideoId);
  const videoId = video.rows[0].id;
  
  // Start vectorization in the background
  await vectorizeYoutubeVideo(youtubeVideoId, videoId);
  
  return res.status(201).json(video.rows[0]);
}));



// UPDATE a video
router.put('/:videoId',  tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId, videoId } = req.params;
  const { title, description } = req.body;
  
  const video = await updateVideo(videoId, folderId, userId, title, description);
  
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }
  
  return res.json(video.rows[0]);
}));

// DELETE a video
router.delete('/:videoId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId, videoId } = req.params;
  
  await deleteVideo(videoId, folderId, userId);
  return res.status(204).send();
}));

export default router; 