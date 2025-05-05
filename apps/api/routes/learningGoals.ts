import { Router } from "express";
import { 
  getGoalById,
  createGoal, 
  updateGoal, 
  updateGoalSteps,
  deleteGoal,
  getGoalsByUserIdPaginated,
  toggleGoalPinned
} from "../lib/db";
import { getAuth } from "@clerk/express";
import { tryCatchWrapper } from "../lib/utils";

const router = Router({ mergeParams: true });

 

// GET  goals for the authenticated user
router.get('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const page = parseInt(req.query.page as string) || 1;
    
  // Validate page parameter
  if (page < 1) {
    return res.status(400).json({ error: 'Invalid page parameter. Page must be >= 1.' });
  }
  const result = await getGoalsByUserIdPaginated(userId, page);
  return res.status(200).json(result);
  
}));



// CREATE a new goal
router.post('/', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { title, description, steps, targetDate } = req.body;
  
  // Validate inputs
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  
  if (!steps || !Array.isArray(steps) || steps.length === 0) {
    return res.status(400).json({ error: 'At least one step is required' });
  }
  
  const newGoal = await createGoal(
    userId,
    title,
    description || '',
    JSON.stringify(steps),
    targetDate
  );
  
  return res.status(201).json(newGoal.rows[0]);
}));

// UPDATE a goal 
router.put('/:goalId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { goalId } = req.params;
  const { title, description, steps, targetDate } = req.body;
  
  // Check if goal exists and belongs to user
  const existingGoal = await getGoalById(goalId, userId);
  
  if (!existingGoal.rows[0]) {
    return res.status(404).json({ error: 'Learning goal not found or you do not have permission to update it' });
  }
  
  // Process steps if provided
  const processedSteps = steps ? JSON.stringify(steps) : existingGoal.rows[0].steps;
  
  const updatedGoal = await updateGoal(
    goalId,
    userId,
    {
      title: title || existingGoal.rows[0].title,
      description: description !== undefined ? description : existingGoal.rows[0].description,
      steps: processedSteps,
      targetDate: targetDate || existingGoal.rows[0].targetDate.split('T')[0]
    }
  );
  
  return res.status(200).json(updatedGoal.rows[0]);
}));

// UPDATE just the steps of a goal
router.put('/:goalId/steps', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { goalId } = req.params;
  const { steps } = req.body;
  
  if (!steps || !Array.isArray(steps)) {
    return res.status(400).json({ error: 'Steps array is required' });
  }
  
  // Check if goal exists and belongs to user
  const existingGoal = await getGoalById(goalId, userId);
  
  if (!existingGoal.rows[0]) {
    return res.status(404).json({ error: 'Learning goal not found or you do not have permission to update it' });
  }
  
  const updatedGoal = await updateGoalSteps(
    goalId,
    userId,
    JSON.stringify(steps)
  );
  
  return res.status(200).json(updatedGoal.rows[0]);
}));


// pin/unpin endpoint
router.put('/:goalId/pin', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { goalId } = req.params;
  const { pinned } = req.body;
  
  // Validate pinned is a boolean
  if (typeof pinned !== 'boolean') {
    return res.status(400).json({ error: 'Pinned status must be a boolean' });
  }
  
  // Check if goal exists and belongs to user
  const existingGoal = await getGoalById(goalId, userId);
  
  if (!existingGoal.rows[0]) {
    return res.status(404).json({ 
      error: 'goal not found or you do not have permission to update it' 
    });
  }
  
  const updatedGoal = await toggleGoalPinned(goalId, userId, pinned);
  
  return res.status(200).json(updatedGoal.rows[0]);
}));


// DELETE a goal
router.delete('/:goalId', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const { goalId } = req.params;
  
  // Check if goal exists and belongs to user
  const existingGoal = await getGoalById(goalId, userId);
  
  if (!existingGoal.rows[0]) {
    return res.status(404).json({ error: 'Learning goal not found or you do not have permission to delete it' });
  }
  
  await deleteGoal(goalId, userId);
  
  return res.status(200).json({ message: 'Learning goal deleted successfully' });
}));
 
export default router;