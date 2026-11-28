export interface User {
  id: string; // Internal UUID
  clerkId: string; // Clerk user ID
  firstName: string;
  lastName: string;
  email: string;
  created_at: string;
  videosAdded?: number;
  streak?: number;
}