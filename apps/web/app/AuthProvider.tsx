'use client';
import { ReactNode, useEffect } from 'react';
import { useAuth } from '@clerk/nextjs';
import { initializeAuth } from '@/lib/apicalls'; // Adjust import path as needed

// This component initializes the auth token getter
export default function AuthProvider({ children }: { children: ReactNode }) {
  const {getToken} = useAuth();
  
  useEffect(() => {
    // Initialize the auth token getter with Clerk's getToken
    initializeAuth(getToken);
  }, [getToken]);
  
  return <>{children}</>;
}