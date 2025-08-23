import { Router } from "express";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";
import { getVideoById, getTimestampNotes, saveTimestampNotes, TimestampNote } from "../lib/db";
import { z } from "zod";


const TimestampNoteSchema = z.object({
  id: z.string().optional(), // Optional because new notes won't have an ID yet
  timestamp: z.string()
    .regex(
      /^(\d+:[0-5]\d:[0-5]\d|[0-9]:[0-5]\d|[0-5]\d:[0-5]\d)$/, 
      "Timestamp must be in one of these formats: M:SS (0:30), MM:SS (25:00), or H:MM:SS (1:20:20)"
    ),
  title: z.string().min(1, "Note title cannot be empty"), // required with validation
  content: z.string().optional(), // optional
  created_at: z.string().optional(), // Will be set by server for new notes
});
const NotesArraySchema = z.array(TimestampNoteSchema);


// Function to sort timestamp notes by newest first
function sortTimestampNotesByNewest(notes: TimestampNote[] | null): TimestampNote[] {
  if (!notes || notes.length === 0) {
    return [];
  }
  
  return [...notes].sort((a, b) => {
    // Convert dates to timestamps for comparison
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();
    return dateB - dateA; // Sort descending (newest first)
  });
}

const router = Router({ mergeParams: true });

// Get all notes for a video
router.get('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  
  // Check if user has access to this video
  const video = await getVideoById(videoId, collectionId, userId);
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }
  
  const notes = await getTimestampNotes(videoId);
  const sortedNotes = sortTimestampNotesByNewest(notes);
  return res.json(sortedNotes);
})); 




// Save all notes for a video
router.post('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId, videoId } = req.params;
  const notes = req.body;
  
  // Check if user has access to this video
  const video = await getVideoById(videoId, collectionId, userId);
  if (!video?.rows[0]) {
    return res.status(404).json({ error: 'Video not found' });
  }
  
  // Validate notes with Zod
  const validationResult = NotesArraySchema.safeParse(req.body);
  
  if (!validationResult.success) {
    return res.status(400).json({
        error: 'Validation failed: The notes contain formatting errors', 
        details: validationResult.error.errors
    });
  } 
  
  // Process notes: add IDs and timestamps for new notes
  const processedNotes = notes.map((note:TimestampNote) => {
    if (!note.id) {
      // New note - add UUID and timestamps
      return {...note,id: crypto.randomUUID(),created_at: new Date().toISOString()};
    } 
    // Existing unchanged note
    return note;
  });
  
  const result = await saveTimestampNotes(videoId, processedNotes);
  const sortedNotes = sortTimestampNotesByNewest(result.rows[0].notes);
  return res.json(sortedNotes);

}));
export default router;