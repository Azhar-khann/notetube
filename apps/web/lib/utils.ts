import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import {  QueryClient } from '@tanstack/react-query';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


export function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}


export const timeStringToSeconds = (timeString: string): number => {
  // Handle pure number strings
  if (/^\d+$/.test(timeString)) {
    return parseInt(timeString);
  }
  
  const parts = timeString.split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 1 && !isNaN(parts[0])) {
    return parts[0];
  }
  return 0;
};



export class MutationStateManager {
  private queryClient: QueryClient;
  
  constructor(queryClient: QueryClient) { // Default 30 min expiration
    this.queryClient = queryClient;

  }
  
  // Set the mutation state
  setState(key: string, isPending: boolean): void {
    // Don't use React hooks here, just use the queryClient directly
    this.queryClient.setQueryData([`${key}MutationState`], isPending);
  }

  // Get the current mutation state
  getState(key: string): boolean {
    const stateData = this.queryClient.getQueryData([`${key}MutationState`]);
    return stateData as boolean;

  }
  
}