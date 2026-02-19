import { Router } from "express";
import { verifyWebhook } from '@clerk/express/webhooks';
import { createUser, createUserSubscription, updateUserSubscription } from './user/db';
import crypto from 'crypto';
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





// Lemonsqueezy webhook handler

router.post('/lemonsqueezy', async (req, res) => {

  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;

  if (!secret) {
    res.status(400).json({ error: 'Required env secrets not set!' });
    return;
  }


  const rawBody = req.body;
  const signature = Buffer.from(
    (req.headers['x-signature'] as string) || '',
    'hex'
  );


  if (signature.length === 0 || rawBody.length === 0) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }


  const hmac = Buffer.from(
    crypto.createHmac('sha256', secret).update(rawBody).digest('hex'),
    'hex'
  );


  if (!crypto.timingSafeEqual(hmac, signature)) {
    res.status(400).json({ error: 'Invalid signature' });
    return;
  } 
 
  // Parse the webhook data
  const data = JSON.parse(rawBody.toString());
  const eventName = data.meta.event_name;

  const attributes = data.data.attributes;
  const customerId = attributes.customer_id;


  try {
    switch (eventName) {
      // Customer first buys a subscription
      case 'subscription_created':
        const userId = data.meta.custom_data?.user_id;
        if (!userId) throw new Error('No user_id found in subscription custom_data');
        const trialEndsAt = attributes.trial_ends_at
          ? new Date(attributes.trial_ends_at)
          : null;
        await createUserSubscription(userId, customerId.toString(), trialEndsAt);
        break;
 
      // Customer cancels the subscription (enters grace period)     
      case 'subscription_cancelled':
        await updateUserSubscription(customerId.toString(), 'pro', 'cancelled');
        break;
       
      // Customer resumes a cancelled subscription
      case 'subscription_resumed':
        await updateUserSubscription(customerId.toString(), 'pro', 'active');
        break;

      // Customer subscription ends (after cancellation or failed payments)
      case 'subscription_expired':
        await updateUserSubscription(customerId.toString(), 'free', 'inactive');
        break;

      default:
        logger.info(`Unhandled event type: ${eventName}`);
    }  
  } catch (error) {
    logger.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
    return;
  }

  res.status(200).json({ message: 'OK' });
});


export default router;