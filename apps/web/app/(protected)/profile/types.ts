export interface User {
  id: string; // Internal UUID
  firstName: string;
  lastName: string;
  email: string; // '' when not set (the local user has no email)
  created_at: string;
  videosAdded?: number;
  streak?: number;
}