'use client'

import { useRouter } from 'next/navigation';
import { PinIcon } from 'lucide-react';
import { pinnedVideo } from '@/lib/apicalls';

interface PinnedVideoProps {
  pinnedVideo: pinnedVideo | null;
  collectionId: string;
}

export const PinnedVideo = ({ pinnedVideo, collectionId }: PinnedVideoProps) => {
  const router = useRouter();
  
  return (
    <div className="bg-white rounded-lg border border-amber-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <PinIcon className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-medium">Pinned Video</h3>
        </div>
      </div>
      
      {pinnedVideo ? (
        <div 
          className="cursor-pointer hover:bg-amber-50 p-3 rounded-md transition-colors border border-amber-100"
          onClick={() => {
            router.push(`/dashboard/${collectionId}/video/${pinnedVideo.id}`);
          }}
        >
          <h4 className="font-medium truncate">{pinnedVideo.title}</h4>
          
          {pinnedVideo.description && (
            <div className="text-xs text-gray-600 mt-1 line-clamp-2 overflow-hidden">
              {pinnedVideo.description}
            </div>
          )}
          
          <div className="flex items-center justify-between mt-2">
            <div className="flex gap-1.5">
              {pinnedVideo.quizSubmitted ? (
                <span className="bg-amber-50 text-amber-800 text-xs px-1.5 py-0.5 rounded-full">
                  Quiz Completed
                </span>
              ) : (
                <span className="bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">
                  Quiz Not Started
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500">
              Added {new Date(pinnedVideo.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>
      ) : (
        <div className="text-center text-gray-400 text-sm py-4">
          Pin a video for quick access
        </div>
      )}
    </div>
  );
};