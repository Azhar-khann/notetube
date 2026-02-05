'use client'

import React from 'react';
import { BookOpen, Lightbulb, BarChart3, Rocket } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { generateBreakdown } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { IconBook2 } from '@tabler/icons-react';

interface GenerateBreakdownProps {
  videoId: string;
}

export default function GenerateBreakdown({ videoId }: GenerateBreakdownProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();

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
        console.log('onError triggered:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate breakdown.",
        variant: "destructive",
      });
    }
  });

  const handleGenerateBreakdown = () => {
    generateBreakdownMutation.mutate();
  };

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
              onClick={handleGenerateBreakdown}
              disabled={generateBreakdownMutation.isPending}
              className={`
                px-8 py-3.5 rounded-full font-medium transition-all duration-200
                flex items-center gap-2 mx-auto
                ${generateBreakdownMutation.isPending
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                  : 'button-color text-white hover:shadow-lg hover:scale-105 active:scale-100'
                }
              `}
            >
              {generateBreakdownMutation.isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                  <span>Generating Breakdown...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-5 h-5" />
                  <span>Generate Breakdown</span>
                </>
              )}
            </button>
            
            
            <p className="text-xs text-gray-500 mt-3">
            This may take a few moments
            </p>
            
          </div>
        </div>
      </div>
    </div>
  );
}