import { Router } from "express";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";
import { getMessages } from "../lib/db";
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
  
  // Get folderId and videoId from parent router
  const { folderId, videoId } = req.params;
  
  // Validate query params
  const { lastId } = messagesQuerySchema.parse(req.query);
  
  const { rows } = await getMessages(userId, folderId, videoId, lastId);
  
  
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
  
  // Get folderId and videoId from parent router
  const { folderId, videoId } = req.params;
  
  // Validate request body
  const { message, isUserMessage, timeFrame } = newMessageSchema.parse(req.body);
  
  // Process the message and generate response
  await handleNewMessage({ userId, folderId, videoId, message, isUserMessage,timeFrame }, res);
}));

export default router;