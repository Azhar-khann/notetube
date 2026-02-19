export interface User {
  id: string; // Internal UUID
  clerkId: string; // Clerk user ID
  firstName: string;
  lastName: string;
  email: string;
  created_at: string;
  subscription: 'free' | 'pro';
  status: string;
  lemonsqueezy_customer_id: string;
  videosAdded?: number;
  trialEndsAt: string | null;
  isOnTrial: boolean;
}