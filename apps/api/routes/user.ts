import { Router } from "express";
import { getUserById , getVideoCreationDatesByUser} from "../lib/db";
import { tryCatchWrapper } from "../lib/utils";
import { getAuth } from "@clerk/express";


const router = Router();

 

router.get('/', tryCatchWrapper(async (req, res) => {
  
  // Get userId from Clerk auth data
  const { userId } = getAuth(req) as { userId: string };
  
  const user = await getUserById(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  return res.json(user);
})); 


router.get('/videoDates', tryCatchWrapper(async (req, res) => {
  const { userId } = getAuth(req) as { userId: string };
  const videoDates = await getVideoCreationDatesByUser(userId);
  return res.status(200).json(videoDates.rows);
}));

  


export default router;