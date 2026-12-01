'use client'

import React from 'react';
import { Check, Loader2, AlertCircle, Info } from 'lucide-react';
import { SaveStatus } from '../hooks/useAutoSave';
import { DEMO_MODE, DEMO_TOOLTIPS } from '@/lib/demo';

interface SaveIndicatorProps {
  status: SaveStatus;
  lastSavedAt?: Date | null;
  onRetry?: () => void;
}

export default function SaveIndicator({ status, lastSavedAt, onRetry }: SaveIndicatorProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  if (DEMO_MODE) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 text-sm">
        <Info className="w-4 h-4 text-gray-400" />
        <span className="text-gray-500">{DEMO_TOOLTIPS.notesNotSaved}</span>
      </div>
    );
  }

  if (status === 'idle') {
    return null;
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2  text-sm">
      {status === 'saving' && (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
          <span className="text-gray-600 font-medium">Saving...</span>
        </>
      )}
      
      {status === 'saved' && (
        <>
          <Check className="w-4 h-4 text-gray-500" />
          <span className="text-gray-600 font-medium">
            {lastSavedAt ? `Saved at ${formatTime(lastSavedAt)}` : 'Saved'}
          </span>
        </>
      )}
      
      {status === 'error' && (
        <>
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-red-600 font-medium">Failed to save</span>
          {onRetry && (
            <button
              onClick={onRetry}
              className="ml-1 text-red-600 underline hover:text-red-700 font-medium"
            >
              Retry
            </button>
          )}
        </>
      )}
    </div>
  );
}