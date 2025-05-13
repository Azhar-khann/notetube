import { Router, Request, Response, NextFunction  } from "express";
import { getcollectionById, getcollectionsByUserId, createcollection, updatecollection, toggleCollectionPinned, deletecollection, getUserById, getcollectionNotes, savecollectionNotes, getPaginatedCollectionsByUserId } from "../lib/db";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils"; 

const router = Router();


// Middleware to check collection creation limits based on subscription
const checkcollectionLimit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = getAuth(req) as { userId: string };

    
    
    // Get user info to check subscription status
    const user = await getUserById(userId);
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return; // Just return without returning the response object
    }
    
    const { subscription, status, collectionCount } = user;

    // Validate collection creation based on subscription rules
    if (subscription === 'free' && collectionCount >= 1) {
      res.status(403).json({ 
        error: 'Free users can only create 1 collection. Please upgrade to Pro for unlimited collections.' 
      });
      return; 
    }
    
    if (subscription === 'pro' && collectionCount >= 1 && status === 'inactive') {
      res.status(403).json({ 
        error: 'You have reached your collection limit. Please reactivate your Pro subscription.' 
      });
      return; 
    }
    
    // If validation passes, proceed to route handler
    next();
  } catch (error) {
    next(error);
  }
};


// GET all collections for the authenticated user
router.get('/', tryCatchWrapper(async (req, res) => {
  // Get userId from Clerk auth data
  const { userId } = getAuth(req) as { userId: string };

   
  const collections = await getcollectionsByUserId(userId);
  return res.status(200).json(collections.rows);
}));



// GET paginated collections for the authenticated user
router.get('/paginated', tryCatchWrapper(async (req, res) => {
  // Get userId from Clerk auth data
  const { userId } = getAuth(req) as { userId: string };
  
  // Parse query parameters with defaults
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 12;
  const searchTerm = (req.query.search as string) || '';
  const sortBy = (req.query.sort as string) || 'recent';
  
  // Get paginated collections
  const result = await getPaginatedCollectionsByUserId(userId, page, limit, searchTerm, sortBy);
  
  return res.status(200).json(result);
}));



// GET a specific collection
router.get('/:collectionId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  
  const collection = await getcollectionById(collectionId, userId);
  
  if (!collection.rows[0]) {
    return res.status(404).json({ error: 'collection not found' });
  }
  
  return res.status(200).json(collection.rows[0]);
}));



// CREATE a new collection
router.post('/', checkcollectionLimit, tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { title, description } = req.body;
  
  const collection = await createcollection(userId, title, description);
  return res.status(201).json(collection.rows[0]);
}));



// UPDATE a collection
router.put('/:collectionId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  const { title, description } = req.body;
  
  const collection = await updatecollection(collectionId, userId, title, description);
  
  if (!collection.rows[0]) {
    return res.status(404).json({ error: 'collection not found or you do not have permission to update it' });
  }
  
  return res.status(200).json(collection.rows[0]);
}));


// PATCH a collection to pin/unpin it
router.patch('/:collectionId/pin', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  const { pinned } = req.body;
  
  // Validate pinned is a boolean
  if (typeof pinned !== 'boolean') {
    return res.status(400).json({ error: 'Pinned status must be a boolean' });
  }
  
  // Check if collection exists and belongs to user
  const existingCollection = await getcollectionById(collectionId, userId);
  
  if (!existingCollection?.rows[0]) {
    return res.status(404).json({ error: 'Collection not found or you do not have permission to update it' });
  }
  
  const collection = await toggleCollectionPinned(collectionId, userId, pinned);
  
  return res.status(200).json(collection.rows[0]);
}));




// GET collection notes
router.get('/:collectionId/notes', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  
  // First check if collection exists and belongs to user
  const collection = await getcollectionById(collectionId, userId);
  
  if (!collection.rows[0]) {
    return res.status(404).json({ error: 'collection not found' });
  }
  
  const notes = await getcollectionNotes(userId, collectionId);
  
  // If no notes exist yet, return empty
  if (!notes.rows[0]) {
    return res.status(200).json({ notes: '', createdAt: null });
  }
  
  return res.status(200).json(notes.rows[0]);
}));

// CREATE/UPDATE collection notes
router.post('/:collectionId/notes', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  const { notes } = req.body;
  
  // First check if collection exists and belongs to user
  const collection = await getcollectionById(collectionId, userId);
  
  if (!collection.rows[0]) {
    return res.status(404).json({ error: 'collection not found' });
  }
  
  const savedNotes = await savecollectionNotes(collectionId, notes);
  
  return res.status(200).json(savedNotes.rows[0]);
}));



// DELETE a collection
router.delete('/:collectionId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { collectionId } = req.params;
  
  const result = await deletecollection(collectionId, userId);
  return res.status(200).json({ error: 'collection deleted successfully' });
}));

export default router;