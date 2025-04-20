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