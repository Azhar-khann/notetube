import { Router, Request, Response } from "express";
import { Webhook } from 'svix'
import { createUser, updateUserSubscription, createUserSubscription, getVideoCreationDatesByUser } from "../lib/db";
import { getUserById } from "../lib/db";
import { Stripe } from 'stripe';
import { tryCatchWrapper } from "../lib/utils";
import { getAuth } from "@clerk/express";


const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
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

  

// clerk webhook
router.post('/webhooks/clerk', async (req, res) => {


    const svixId = req.headers['svix-id'];
    const svixTimestamp = req.headers['svix-timestamp'];
    const svixSignature = req.headers['svix-signature'];
  
    if (!svixId || !svixTimestamp || !svixSignature) {
      res.status(400).json({
        error: 'Error: Missing SVIX headers',
      });
      return; // Ensure the function ends after sending a response
    }
  
    const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);
    let evt: any;
  
    try {
      evt = wh.verify(
        JSON.stringify(req.body),
        {
          'svix-id': svixId as string,
          'svix-timestamp': svixTimestamp as string,
          'svix-signature': svixSignature as string,
        }
      );
    } catch (err) {
      console.log('Error verifying webhook:', err);
      res.status(400).json({
        error: 'Error verifying webhook',
      });
      return;
    }
  
    const eventType = evt.type;
  
    if (eventType === 'user.created') {
        const { id, email_addresses, username, first_name, last_name, created_at } = evt.data;

        try {
            await createUser({clerkId: id,email: email_addresses[0]?.email_address,username,firstName: first_name,lastName: last_name,createdAt: created_at,});
            res.status(200).json({message: 'User created successfully', userId: id});
        } catch (error) {
            console.log('failed to create user')
            res.status(500).json({error: 'Failed to create user'});
        }
        return;
    
    }
  
    res.status(200).json({message: 'Webhook received',});
});



// stripe webhook
router.post('/webhooks/stripe',  async (req, res): Promise<void> => {
    let event: Stripe.Event;
  
    try {
      // Verify webhook signature
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers['stripe-signature']!,
        stripeWebhookSecret
      );
    } catch (err:any) {
      console.error('⚠️ Webhook signature verification failed.', err);
      res.status(400).send(`Webhook Error: ${err.message}`);
      return
    }
  
    // Handle the event
    try {
      switch (event.type) {
        case 'customer.subscription.created':
          const subscriptionCreated = event.data.object as Stripe.Subscription;
          await handleSubscriptionCreated(subscriptionCreated);
          break;
  
        case 'customer.subscription.updated':
          const subscriptionUpdated = event.data.object as Stripe.Subscription;
          await handleSubscriptionUpdated(subscriptionUpdated);
          break;
  
        case 'customer.subscription.deleted':
          const subscriptionDeleted = event.data.object as Stripe.Subscription;
          await handleSubscriptionDeleted(subscriptionDeleted);
          break;
  
        default:
          console.log(`Unhandled event type ${event.type}`);
      }
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
      return
    }
  
    // Return a 200 response to acknowledge receipt of the event
    res.json({ received: true });
});
  
    
  






async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
    const customerId = subscription.customer as string;
    
    try {        
        // Get the latest session for this customer
        const sessions = await stripe.checkout.sessions.list({
            customer: customerId,
            limit: 1
        });
        const latestSession = sessions.data[0];
        
        // Get the user_id from the client_reference_id
        const userId = latestSession.client_reference_id;
        
        if (!userId) {
            throw new Error('No clerk_id found in session metadata');
        }
        
        const updatedUser = await createUserSubscription(userId, customerId);
        
        
      
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw error;
    }
} 

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const customerId = subscription.customer as string;
    const status = subscription.status;
    const cancelAtPeriodEnd = subscription.cancel_at_period_end;

    try {
        if (status === 'active' && cancelAtPeriodEnd) {
            // User has cancelled but can still use pro features until period ends
            const updatedUser = await updateUserSubscription(customerId,'pro','cancelled');
            
        } else if (status === 'active' && !cancelAtPeriodEnd) {
            // User has reactivated their subscription
            const updatedUser = await updateUserSubscription(customerId,'pro','active');
            
        }
    } catch (error) {
        console.error('Error updating subscription:', error);
        throw error;
    }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    const customerId = subscription.customer as string;
    
    try {
        const updatedUser = await updateUserSubscription(customerId,'pro','inactive');
       
    } catch (error) {
        console.error('Error updating subscription:', error);
        throw error;
    }
}

export default router;