'use client'

import React, { useState, useEffect } from 'react';
import { BookOpen, Lightbulb, Clock, Rocket, BookText } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { generateReadings } from '../apiCalls';
import { fetchActiveTasks } from '@/app/shared/apiCalls/generationTasks';
import { useToast } from '@/app/external/hooks/use-toast';

const FILL_DURATION = 32; // seconds

interface GenerateReadingsProps {
  videoId: string;
}

export default function GenerateReadings({ videoId }: GenerateReadingsProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const [barAnimating, setBarAnimating] = useState(false);

  const generateReadingsMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      return generateReadings(videoId, token || '');
    },
    onSuccess: (newReadings) => {
      toast({
        title: "Readings Generated!",
        description: "Your curated reading list is ready to explore.",
      });
      queryClient.setQueryData(['readings', videoId], newReadings);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate readings.",
        variant: "destructive",
      });
    }
  });

  // Poll for active readings task (detects resumed generation after refresh)
  const { data: activeTasks, isLoading: isLoadingTasks } = useQuery({
    queryKey: ['generation-tasks', 'readings', videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { tasks: [] };
      return fetchActiveTasks(token, 'readings', videoId);
    },
    gcTime: 0,
    refetchInterval: (query) => {
      const tasks = query.state.data?.tasks || [];
      return tasks.some((t: { status: string }) => t.status === 'processing') ? 3000 : false;
    },
  });

  // Poll for active process_video task (video still processing)
  const { data: processVideoTasks } = useQuery({
    queryKey: ['generation-tasks', 'process_video', videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { tasks: [] };
      return fetchActiveTasks(token, 'process_video', videoId);
    },
    refetchInterval: (query) => {
      const tasks = query.state.data?.tasks || [];
      return tasks.some((t: { status: string }) => t.status === 'processing') ? 3000 : false;
    },
  });

  const isVideoProcessing = !!processVideoTasks?.tasks?.find((t: { status: string }) => t.status === 'processing');
  const activeTask = activeTasks?.tasks?.find((t: { status: string }) => t.status === 'processing');
  const isGenerating = generateReadingsMutation.isPending || !!activeTask;
  const isDisabled = isGenerating || isVideoProcessing || isLoadingTasks;
  const effectiveStartTime = activeTask ? new Date(activeTask.createdAt).getTime() : null;

  // Detect completion from polling (backend finished while we were away)
  useEffect(() => {
    const completedTask = activeTasks?.tasks?.find((t: { status: string }) => t.status === 'completed');
    if (completedTask && !generateReadingsMutation.isPending) {
      queryClient.invalidateQueries({ queryKey: ['readings', videoId] });
      toast({ title: "Readings Generated!", description: "Your curated reading list is ready." });
    }
  }, [activeTasks, generateReadingsMutation.isPending, queryClient, toast, videoId]);

  // Double-rAF animation
  useEffect(() => {
    if (!isGenerating) { setBarAnimating(false); return; }
    setBarAnimating(false);
    let id2: number;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => setBarAnimating(true));
    });
    return () => { cancelAnimationFrame(id1); cancelAnimationFrame(id2); };
  }, [isGenerating]);

  // Bar calculations
  const elapsedSec = effectiveStartTime ? (Date.now() - effectiveStartTime) / 1000 : 0;
  const elapsedPercent = Math.min(95, (elapsedSec / FILL_DURATION) * 95);
  const remainingSec = Math.max(0.5, FILL_DURATION - elapsedSec);
  const barWidth = barAnimating ? '95%' : `${elapsedPercent}%`;
  const barTransition = barAnimating ? `width ${remainingSec}s ease-out` : 'none';

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-300px)]">
      <div className="w-full max-w-2xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-6 sm:space-y-8">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
                <BookText className="w-10 h-10 sm:w-12 sm:h-12 text-gray-500" strokeWidth={1.5}/>
              </div>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-3 sm:space-y-4">
            <h2 className="text-2xl sm:text-3xl font-normal text-gray-600/90 font-serif px-4">
              No Readings Yet
            </h2>
            <p className="text-sm sm:text-[0.95rem] text-gray-500 max-w-md mx-auto leading-relaxed px-4">
              Generate AI-curated reading materials to deepen your understanding with articles, documentation, and resources tailored to this video&apos;s content.
            </p>
          </div>

          {/* Features */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 py-4 px-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500 flex-shrink-0" />
              <span>Curated articles</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-gray-300" />
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500 flex-shrink-0" />
              <span>Topic-focused</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-gray-300" />
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500 flex-shrink-0" />
              <span>Read time estimates</span>
            </div>
          </div>

          {/* Generate Button */}
          <div className="pt-2 sm:pt-4">
            <button
              onClick={() => generateReadingsMutation.mutate()}
              disabled={isDisabled}
              className={`px-6 py-3 sm:px-8 sm:py-3.5 rounded-full font-medium transition-all duration-200 flex items-center gap-2 mx-auto text-sm sm:text-base text-white ${
                isDisabled
                  ? 'button-color opacity-80 cursor-not-allowed'
                  : 'button-color hover:shadow-lg hover:scale-105 active:scale-100'
              }`}
            >
              {isLoadingTasks ? (
                <>
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Loading...</span>
                </>
              ) : isVideoProcessing ? (
                <>
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Video is processing...</span>
                </>
              ) : isGenerating ? (
                <>
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Generating Readings...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Generate Readings</span>
                </>
              )}
            </button>

            {isGenerating && (
              <div className="w-full max-w-xs mx-auto mt-4">
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full button-color rounded-full"
                    style={{ width: barWidth, transition: barTransition }}
                  />
                </div>
              </div>
            )}

            <p className="text-[10px] sm:text-xs text-gray-500 mt-2 sm:mt-3">
              This may take a few moments
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
