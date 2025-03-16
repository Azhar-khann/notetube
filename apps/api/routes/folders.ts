import { Router, Request, Response, NextFunction  } from "express";
import { getFolderById, getFoldersByUserId, createFolder, updateFolder, deleteFolder, getUserById } from "../lib/db";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils"; 

const router = Router();


// Middleware to check folder creation limits based on subscription
const checkFolderLimit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = getAuth(req) as { userId: string };

    
    
    // Get user info to check subscription status
    const user = await getUserById(userId);
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return; // Just return without returning the response object
    }
    
    const { subscription, status, foldercount } = user;

    // Validate folder creation based on subscription rules
    if (subscription === 'free' && foldercount >= 1) {
      res.status(403).json({ 
        error: 'Free users can only create 1 folder. Please upgrade to Pro for unlimited folders.' 
      });
      return; 
    }
    
    if (subscription === 'pro' && foldercount >= 1 && status === 'inactive') {
      res.status(403).json({ 
        error: 'You have reached your folder limit. Please reactivate your Pro subscription.' 
      });
      return; 
    }
    
    // If validation passes, proceed to route handler
    next();
  } catch (error) {
    next(error);
  }
};


// GET all folders for the authenticated user
router.get('/', tryCatchWrapper(async (req, res) => {
  // Get userId from Clerk auth data
  const { userId } = getAuth(req) as { userId: string };
   
  const folders = await getFoldersByUserId(userId);
  return res.status(200).json(folders.rows);
}));



// GET a specific folder
router.get('/:folderId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId } = req.params;
  
  const folder = await getFolderById(folderId, userId);
  
  if (!folder.rows[0]) {
    return res.status(404).json({ error: 'Folder not found' });
  }
  
  return res.status(200).json(folder.rows[0]);
}));



// CREATE a new folder
router.post('/', checkFolderLimit, tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { title, description } = req.body;
  
  const folder = await createFolder(userId, title, description);
  return res.status(201).json(folder.rows[0]);
}));



// UPDATE a folder
router.put('/:folderId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId } = req.params;
  const { title, description } = req.body;
  
  const folder = await updateFolder(folderId, userId, title, description);
  
  if (!folder.rows[0]) {
    return res.status(404).json({ error: 'Folder not found or you do not have permission to update it' });
  }
  
  return res.status(200).json(folder.rows[0]);
}));



// DELETE a folder
router.delete('/:folderId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { folderId } = req.params;
  
  const result = await deleteFolder(folderId, userId);
  return res.status(200).json({ error: 'Folder deleted successfully' });
}));

export default router;