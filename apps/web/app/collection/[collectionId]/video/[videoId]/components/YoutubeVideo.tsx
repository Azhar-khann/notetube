'use client'
import React, { RefObject, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { updateVideoProgress } from '../apiCalls';

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

type YoutubeVideoProps = {
  playerRef: RefObject<HTMLDivElement>;
  youtubeVideoId?: string;
  collectionId: string;
  videoId: string;
  watchProgress?: number; // in seconds
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onPlayerReady?: (player: any) => void;
  onTimeUpdate?: (currentTime: number) => void;
};

export default function YoutubeVideo({ 
  playerRef, 
  youtubeVideoId, 
  collectionId,
  videoId,
  watchProgress = 0,
  onPlayerReady,
  onTimeUpdate
}: YoutubeVideoProps) {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const timeUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerInstanceRef = useRef<any>(null);
  const isTrackingRef = useRef<boolean>(false);
  const hasSetInitialTime = useRef<boolean>(false);
  const lastSavedProgress = useRef<number>(watchProgress);
  const watchProgressRef = useRef<number>(watchProgress);
  watchProgressRef.current = watchProgress;

  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async (progress: number) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return updateVideoProgress(token, videoId, { progress });
    },
    onSuccess: () => {
      // Invalidate the video query to refetch updated progress
      queryClient.invalidateQueries({ queryKey: ['video', collectionId, videoId] });
      queryClient.invalidateQueries({ queryKey: ['collection-videos', collectionId] });
    },
    onError: (error) => {
      console.error('Failed to update progress:', error);
    }
  });

  useEffect(() => {
    // Reset the flag when video changes
    hasSetInitialTime.current = false;
    // Update last saved progress when video changes
    lastSavedProgress.current = watchProgressRef.current;

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const first = document.getElementsByTagName('script')[0];
      first.parentNode?.insertBefore(tag, first);
    }

    window.onYouTubeIframeAPIReady = () => {
      if (youtubeVideoId && playerRef.current) {
        new window.YT.Player(playerRef.current, {
          videoId: youtubeVideoId,
          playerVars: {
            modestbranding: 1,
            rel: 0,
            start: watchProgressRef.current > 0 ? Math.floor(watchProgressRef.current) : undefined,
          },
          events: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onReady: (e: any) => {
              console.log('Player ready event fired');
              playerInstanceRef.current = e.target;
              
              // Seek to watch progress if available and not already set
              if (watchProgressRef.current > 0 && !hasSetInitialTime.current) {
                e.target.seekTo(watchProgressRef.current, true);
                hasSetInitialTime.current = true;
              }
              
              onPlayerReady?.(e.target);
            },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onStateChange: (e: any) => {
              const YT = window.YT;
              
              // Check for playing state - use both numeric and constant for reliability
              if (e.data === 1 || (YT && YT.PlayerState && e.data === YT.PlayerState.PLAYING)) {
                startProgressTracking(e.target);
                startTimeUpdateTracking(e.target);
                isTrackingRef.current = true;
              } else {
                stopProgressTracking();
                stopTimeUpdateTracking();
                isTrackingRef.current = false;
              }
            }
          }
        });
      }
    };

    if (window.YT && window.YT.Player) {
      window.onYouTubeIframeAPIReady();
    }

    return () => {
      stopProgressTracking();
      stopTimeUpdateTracking();
      hasSetInitialTime.current = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeVideoId]);

  // Resync currentVideoTime immediately when the user returns to the tab,
  // in case the browser throttled the setInterval while the tab was hidden.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && playerInstanceRef.current && onTimeUpdate) {
        try {
          const currentTime = Math.floor(playerInstanceRef.current.getCurrentTime());
          if (currentTime > 0) onTimeUpdate(currentTime);
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [onTimeUpdate]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const startProgressTracking = (player: any) => {
    stopProgressTracking();
    progressIntervalRef.current = setInterval(() => {
      try {
        if (player && typeof player.getCurrentTime === 'function' && typeof player.getDuration === 'function') {
          const currentTime = player.getCurrentTime();
          const duration = player.getDuration();
          
          if (duration > 0) {
            const progress = Math.floor(currentTime);
            
            // Only update if current progress is greater than last saved progress
            if (progress > lastSavedProgress.current) {
              lastSavedProgress.current = progress;
              updateProgressMutation.mutate(progress);
            }
          }
        }
      } catch (error) {
        console.error('Error in progress tracking:', error);
      }
    }, 30000); // every 30 seconds
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const startTimeUpdateTracking = (player: any) => {
    stopTimeUpdateTracking();
    
    if (onTimeUpdate) {
      timeUpdateIntervalRef.current = setInterval(() => {
        try {
          if (player && typeof player.getCurrentTime === 'function') {
            const currentTime = player.getCurrentTime();
            const timeInSeconds = Math.floor(currentTime);
            onTimeUpdate(timeInSeconds);
          }
        } catch (error) {
          console.error('Error in time update tracking:', error);
        }
      }, 3000);
    }
  };

  const stopProgressTracking = () => {
    if (progressIntervalRef.current) {
      console.log('Stopping progress tracking');
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const stopTimeUpdateTracking = () => {
    if (timeUpdateIntervalRef.current) {
      console.log('Stopping time update tracking');
      clearInterval(timeUpdateIntervalRef.current);
      timeUpdateIntervalRef.current = null;
    }
  };

  return (
    <div className="w-full h-full">
      <div ref={playerRef} className="w-full h-full" />
    </div>
  );
}