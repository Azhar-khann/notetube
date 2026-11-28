'use client'

import React, { useState, useEffect } from 'react';
import { BookOpen, Lightbulb, BarChart3, Rocket } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { generateBreakdown } from '../apiCalls';
import { fetchActiveTasks } from '@/app/shared/apiCalls/generationTasks';
import { useToast } from '@/app/external/hooks/use-toast';
import { IconBook2 } from '@tabler/icons-react';

const FILL_DURATION = 32; // seconds

interface GenerateBreakdownProps {
  videoId: string;
}

export default function GenerateBreakdown({ videoId }: GenerateBreakdownProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const [barAnimating, setBarAnimating] = useState(false);

  const generateBreakdownMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return generateBreakdown(token, videoId);
    },
    onSuccess: () => {
      toast({
        title: "Breakdown Generated!",
        description: "Your video breakdown is ready to explore.",
      });
      queryClient.invalidateQueries({ queryKey: ['breakdown', videoId] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate breakdown.",
        variant: "destructive",
      });
    }
  });

  // Poll for active breakdown task (detects resumed generation after refresh)
  const { data: activeTasks, isLoading: isLoadingTasks } = useQuery({
    queryKey: ['generation-tasks', 'breakdown', videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { tasks: [] };
      return fetchActiveTasks(token, 'breakdown', videoId);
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
  const isGenerating = generateBreakdownMutation.isPending || !!activeTask;
  const isDisabled = isGenerating || isVideoProcessing || isLoadingTasks;
  const effectiveStartTime = activeTask ? new Date(activeTask.createdAt).getTime() : null;

  // Detect completion from polling (backend finished while we were away)
  useEffect(() => {
    const completedTask = activeTasks?.tasks?.find((t: { status: string }) => t.status === 'completed');
    if (completedTask && !generateBreakdownMutation.isPending) {
      queryClient.invalidateQueries({ queryKey: ['breakdown', videoId] });
      toast({ title: "Breakdown Generated!", description: "Your video breakdown is ready." });
    }
  }, [activeTasks, generateBreakdownMutation.isPending, queryClient, toast, videoId]);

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
      <div className="w-full max-w-2xl mx-auto px-6">
        <div className="text-center space-y-8">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 flex items-center justify-center">
                <IconBook2 className="w-12 h-12 text-gray-500" strokeWidth={1.5}/>
              </div>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-4">
            <h2 className="text-3xl font-normal text-gray-500 font-serif">
              No Breakdown Yet
            </h2>
            <p className="text-[0.95rem] text-gray-500 max-w-md mx-auto leading-relaxed">
              Generate an AI-powered breakdown to unlock key insights, concept breakdowns, and a visual learning roadmap for this video.
            </p>
          </div>

          {/* Features */}
          <div className="flex items-center justify-center gap-8 py-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Lightbulb className="w-4 h-4 text-gray-500" />
              <span>Key concepts</span>
            </div>
            <div className="w-px h-6 bg-gray-300" />
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <BarChart3 className="w-4 h-4 text-gray-500" />
              <span>Topic breakdown</span>
            </div>
            <div className="w-px h-6 bg-gray-300" />
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <BookOpen className="w-4 h-4 text-gray-500" />
              <span>Visual map</span>
            </div>
          </div>

          {/* Generate Button */}
          <div className="pt-4">
            <button
              onClick={() => generateBreakdownMutation.mutate()}
              disabled={isDisabled}
              className={`px-8 py-3.5 rounded-full font-medium transition-all duration-200 flex items-center gap-2 mx-auto text-white ${
                isDisabled
                  ? 'button-color opacity-80 cursor-not-allowed'
                  : 'button-color hover:shadow-lg hover:scale-105 active:scale-100'
              }`}
            >
              {isLoadingTasks ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Loading...</span>
                </>
              ) : isVideoProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Video is processing...</span>
                </>
              ) : isGenerating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Generating Breakdown...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-5 h-5" />
                  <span>Generate Breakdown</span>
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

            <p className="text-xs text-gray-500 mt-3">
            This may take a few moments
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
