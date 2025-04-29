import { Router, Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { getVideoById, getVideosByCollection, createVideo, updateVideo, deleteVideo, getUserById,  } from "../lib/db";
import { tryCatchWrapper, getVideoDurationFromTranscript,fetchTranscript } from "../lib/utils";
import { vectorizeYoutubeVideo } from "../services/vectorizeYoutubeVideo";

const router = Router({ mergeParams: true }); // Important: mergeParams gives access to parent router params


const checkVideoLimit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = getAuth(req) as { userId: string };
    const { youtubeVideoId } = req.body;
    
    // Get user info to check subscription status
    const user = await getUserById(userId);
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    const { subscription, status, videoCount } = user;

    // check if Youtube video transcript exists
    const transcript = await fetchTranscript(youtubeVideoId);
    if (!transcript) {
        res.status(400).json({ error: 'Could not fetch transcript. Please ensure the YouTube video exists and has captions enabled.' });
        return;
    }
    const videoDurationInMinutes = await getVideoDurationFromTranscript({transcript});
    
    
    // Validate video creation based on subscription rules
    if (subscription === 'free' && videoCount >= 1) {
      res.status(403).json({
        error: 'Free users can only create 2 videos. Please upgrade to Pro for unlimited videos.'
      });
      return;
    }
    
    if (subscription === 'pro' && videoCount >= 1 && status === 'inactive') {
      res.status(403).json({
        error: 'You have reached your video limit. Please reactivate your Pro subscription.'
      });
      return;
    }

    // Check video length restrictions for free users and inactive pro users
    if (subscription === 'free' || (subscription === 'pro' && status === 'inactive' )) {
        // 30 minutes limit
        if (videoDurationInMinutes > 30) {
          res.status(403).json({
            error: `Videos longer than 30 minutes are not allowed. Please upgrade to Pro for 2 hour video length.`
          });
          return
        }   
    }
    // Check video length restrictions for active or cancelled pro users
    if (subscription === 'pro') {
        // 2 hour limit for active pro users
        if (videoDurationInMinutes > 120) {
            res.status(403).json({
              error: `Videos longer than 2 hours are not allowed even for Pro users.`
            });
            return;
        }
    }
     
    // If validation passes, proceed to route handler
    next();
  } catch (error) {
    res.status(500).json({ error: 'Could not process video' });
    return
  }
};




// GET all videos in a collection
router.get('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params; // collectionId comes from parent router
  
  const videos = await getVideosByCollection(collectionId, userId);
  return res.json(videos?.rows || []);
}));



// GET a specific video
router.get('/:videoId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  
  const video = await getVideoById(videoId, collectionId, userId);
  
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }  
  
  // Get video length using the YouTube transcript
  try {
    const youtubeVideoId = video.rows[0].youtube_video_id;
    const transcript = await fetchTranscript(youtubeVideoId);
    const videoDurationInMinutes = getVideoDurationFromTranscript({transcript});
    
    // Add duration to the response
    return res.json({...video.rows[0],videoDurationInMinutes});
  } catch (error) {
    console.error('Error fetching video duration:', error);
    // Still return the video data if duration fetch fails
    return res.json(video.rows[0]);
  }
}));
 



// CREATE a new video
router.post('/', checkVideoLimit, tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  const { title, description, youtubeVideoId, timeStamp } = req.body;
  
  const video = await createVideo(userId, collectionId, title, description, youtubeVideoId, timeStamp);
  const videoId = video.rows[0].id;
  
  // Start vectorization in the background
  await vectorizeYoutubeVideo(youtubeVideoId, videoId);
  
  return res.status(201).json(video.rows[0]);
  return
}));



// UPDATE a video
router.put('/:videoId',  tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  const { title, description,pinned } = req.body;
  
  const video = await updateVideo(videoId, collectionId, userId, title, description,pinned);
  
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }
  
  return res.json(video.rows[0]);
}));

// DELETE a video
router.delete('/:videoId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  
  await deleteVideo(videoId, collectionId, userId);
  return res.status(204).send();
}));

export default router; 