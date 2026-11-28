import { Router } from "express";
import { verifyWebhook } from '@clerk/express/webhooks';
import { createUser } from './user/db';
import logger from '../lib/logger';

const router = Router();

// Clerk webhook handler
router.post('/clerk', async (req, res) => {
  logger.info('Received Clerk webhook');
    try {
      // Verify the webhook using Clerk's built-in function
      const evt = await verifyWebhook(req);
      
      const { id } = evt.data;  
      const eventType = evt.type;
      
      // Handle different event types
      if (eventType === 'user.created') {
        // Extract user data from the webhook payload
        const { id, email_addresses, username, first_name, last_name, } = evt.data;
        
        // Create user in our database
        await createUser({clerkId: id,email: email_addresses[0]?.email_address,username,firstName: first_name,lastName: last_name});
      } 
      // Return a 200 response to acknowledge receipt
      res.status(200).send('Webhook received');
      return
    } catch (err) {
      logger.error('Error verifying webhook:', err);
      res.status(400).send('Error verifying webhook');
      return
    }
});

export default router;