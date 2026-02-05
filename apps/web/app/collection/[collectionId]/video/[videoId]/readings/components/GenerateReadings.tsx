'use client'

import React from 'react';
import { BookOpen, Lightbulb, Clock, Rocket, BookText } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { generateReadings } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { useAuth } from '@clerk/nextjs'; // or your auth provider

interface GenerateReadingsProps {
  videoId: string;
}

export default function GenerateReadings({ videoId }: GenerateReadingsProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth(); // Get token from auth provider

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

  const handleGenerateReadings = () => {
    generateReadingsMutation.mutate();
  };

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
              onClick={handleGenerateReadings}
              disabled={generateReadingsMutation.isPending}
              className={`
                px-6 py-3 sm:px-8 sm:py-3.5 rounded-full font-medium transition-all duration-200
                flex items-center gap-2 mx-auto text-sm sm:text-base
                ${generateReadingsMutation.isPending
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                  : 'button-color text-white hover:shadow-lg hover:scale-105 active:scale-100'
                }
              `}
            >
              {generateReadingsMutation.isPending ? (
                <>
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                  <span>Generating Readings...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Generate Readings</span>
                </>
              )}
            </button>
            
            <p className="text-[10px] sm:text-xs text-gray-500 mt-2 sm:mt-3">
              This may take a few moments
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}