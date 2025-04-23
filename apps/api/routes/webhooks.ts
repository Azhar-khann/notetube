import { Router } from "express";
import { Stripe } from 'stripe';
import { verifyWebhook } from '@clerk/express/webhooks';
import { createUser, updateUserSubscription, createUserSubscription } from "../lib/db";

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

// Clerk webhook handler
router.post('/clerk', async (req, res) => {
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
      console.error('Error verifying webhook:', err);
      res.status(400).send('Error verifying webhook');
      return
    }
});





// Stripe webhook handler
router.post('/stripe', async (req, res) => {
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature']!,
      stripeWebhookSecret
    );
  } catch (err: any) {
    console.error('⚠️ Webhook signature verification failed.', err);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  try {
    switch (event.type) {
      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
    }
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
    return;
  }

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
      await updateUserSubscription(customerId, 'pro', 'cancelled');
    } else if (status === 'active' && !cancelAtPeriodEnd) {
      // User has reactivated their subscription
      await updateUserSubscription(customerId, 'pro', 'active');
    }
  } catch (error) {
    console.error('Error updating subscription:', error);
    throw error;
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;
  
  try {
    await updateUserSubscription(customerId, 'pro', 'inactive');
  } catch (error) {
    console.error('Error updating subscription:', error);
    throw error;
  }
}

export default router;