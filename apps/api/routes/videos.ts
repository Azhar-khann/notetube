import { Router, Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { getVideoById, getVideosByCollection, createVideo, updateVideo, deleteVideo, getUserById, toggleVideoPinned, getPaginatedVideosByCollection  } from "../lib/db";
import { tryCatchWrapper, getVideoDurationFromTranscript,fetchTranscript } from "../lib/utils";
import { vectorizeYoutubeVideo } from "../services/vectorizeYoutubeVideo";
import { Pinecone } from "@pinecone-database/pinecone";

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


// GET paginated videos for a collection
router.get('/paginated', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params; // collectionId comes from parent router
  
  // Parse query parameters with defaults
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const searchTerm = (req.query.search as string) || '';
  const sortBy = (req.query.sort as string) || 'recent';
  
  // Get paginated videos
  const result = await getPaginatedVideosByCollection(collectionId, userId, page, limit,searchTerm,sortBy);
  
  return res.status(200).json(result);
}));



// GET a specific video
router.get('/:videoId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  
  const video = await getVideoById(videoId, collectionId, userId);
  
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }  
   
  return res.json(video.rows[0]);
}));
 



// CREATE a new video
router.post('/', checkVideoLimit, tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  const { title, description, youtubeVideoId, timeStamp } = req.body;

  const transcript = await fetchTranscript(youtubeVideoId);
  const videoDurationInMinutes = await getVideoDurationFromTranscript({transcript});
  
  const video = await createVideo(userId, collectionId, title, description, youtubeVideoId, timeStamp, videoDurationInMinutes);
  const videoId = video.rows[0].id;
  
  // Start vectorization in the background
  await vectorizeYoutubeVideo(transcript!, youtubeVideoId, videoId);
  
  return res.status(201).json(video.rows[0]);

}));



// UPDATE a video
router.put('/:videoId',  tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  const { title, description } = req.body;
  
  const video = await updateVideo(videoId, collectionId, userId, title, description);
  
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }
  
  return res.json(video.rows[0]);
}));


router.patch('/:videoId/pin', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  const { pinned } = req.body;
  
  // Validate pinned is a boolean
  if (typeof pinned !== 'boolean') {
    return res.status(400).json({ error: 'Pinned status must be a boolean' });
  }
  
  // Check if video exists and belongs to user
  const existingVideo = await getVideoById(videoId, collectionId, userId);
  
  if (!existingVideo?.rows[0]) {
    return res.status(404).json({ error: 'Video not found or you do not have permission to update it' });
  }
  
  const video = await toggleVideoPinned(videoId, collectionId, userId, pinned);
  
  return res.status(200).json(video.rows[0]);
}));

// DELETE a video
router.delete('/:videoId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  await deleteVideo(videoId, collectionId, userId);
  
  const pinecone = new Pinecone();
  const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX!);
    // Delete all vectors in the namespace matching this videoId
  await pineconeIndex.namespace(videoId.toString()).deleteAll();
  return res.status(204).send();
}));

export default router; 