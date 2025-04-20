import { Router } from "express";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";
import { getMessages, getVideoById } from "../lib/db";
import { z } from "zod";
import { handleNewMessage } from "../services/handleNewMessage";


// Use mergeParams to access parent route params
const router = Router({ mergeParams: true });


const messagesQuerySchema = z.object({
  lastId: z.coerce.number().int().nonnegative().default(0),
});


 
/**
 * GET /messages?lastId=0
 * 
 * Returns up to 10 messages in descending ID order:
 * - If lastId=0, returns newest 10
 * - Otherwise, returns 10 messages older than lastId
 */
router.get('/', tryCatchWrapper(async (req, res) => {
  // Get authenticated user ID
  const { userId } = getAuth(req) as { userId: string };
  
  // Get collectionId and videoId from parent router
  const { collectionId, videoId } = req.params;
  
  // Validate query params
  const { lastId } = messagesQuerySchema.parse(req.query);
  
  const { rows } = await getMessages(userId, collectionId, videoId, lastId);
  
  
  // Return descending up to 10 messages
  return res.json(rows);
}));
 

//Creates a new message for the video and generates a response
const newMessageSchema = z.object({
  message: z.string().min(1),
  isUserMessage: z.boolean(),
  timeFrame: z.object({
    startTime: z.number(),
    endTime: z.number()
  }).optional()
});



router.post('/', tryCatchWrapper(async (req, res) => {
  // Get authenticated user ID
  const { userId } = getAuth(req) as { userId: string };
  
  // Get collectionId and videoId from parent router
  const { collectionId, videoId } = req.params;
  
  // Validate request body
  const { message, isUserMessage, timeFrame } = newMessageSchema.parse(req.body);
  
  // Process the message and generate response
  await handleNewMessage({ userId, collectionId, videoId, message, isUserMessage,timeFrame }, res);
}));

router.post('/', async (req, res) => {
  try {
      const { userId } = getAuth(req) as { userId: string };
      const { collectionId, videoId } = req.params as { collectionId: string, videoId: string };
      const { message, isUserMessage } = newMessageSchema.parse(req.body);
       
      // Verify video ownership
      const video = await getVideoById(videoId, collectionId, userId);
  
        if (!video.rows[0]) {
            res.status(404).json({ error: 'Video not found or you do not have permission' });
            return
        }
      
      await handleNewMessage({ userId, collectionId, videoId, message, isUserMessage }, res);
      // Don't send another response here - handleNewMessage handles the response
  } catch (error) {
      // Only send error response if headers haven't been sent
      if (!res.headersSent) {
          res.status(500).json({ error: 'An error occurred' });
      }
      console.error('Error in message route:', error);
  }
});


export default router;