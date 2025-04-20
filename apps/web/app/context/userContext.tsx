'use client'

import { createContext, useContext, ReactNode } from 'react';
import { useAuth } from '@clerk/nextjs';
import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@/lib/apicalls';

interface User {
  userId: string
  subscription: string;
  status: string;
  videoCount: number;
  folderCount: number;
}

const UserContext = createContext<User | null>(null);

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within UserProvider');
  return context;
};

export function UserProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => fetchUser(),
    enabled: !!userId
  });

  return (
    <UserContext.Provider value={user || null}>
      {children}
    </UserContext.Provider>
  );
}