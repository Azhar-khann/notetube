import { User } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

export async function fetchUserProfile(token: string): Promise<User> {
  const res = await fetch(`${baseUrl}/user`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch user profile');
  }

  const data = await res.json();
  return data as User;
}