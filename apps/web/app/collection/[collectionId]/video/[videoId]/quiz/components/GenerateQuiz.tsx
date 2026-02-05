'use client'

import React from 'react';
import { Sparkles, Brain, Target, Rocket, GraduationCap } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { generateQuiz } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';

interface GenerateQuizProps {
  videoId: string;
}

export default function GenerateQuiz({ videoId }: GenerateQuizProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();

  const generateQuizMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return generateQuiz(token, videoId);
    },
    onSuccess: (newQuiz) => {
      toast({
        title: "Quiz Generated!",
        description: "Your quiz is ready. Good luck!",
      });
      queryClient.setQueryData(['quiz', videoId], newQuiz);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate quiz.",
        variant: "destructive",
      });
    }
  });

  const handleGenerateQuiz = () => {
    generateQuizMutation.mutate();
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-300px)] mb-10">
      <div className="w-full max-w-2xl mx-auto px-6">
        <div className="text-center space-y-8">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 flex items-center justify-center">
                <GraduationCap className="w-12 h-12 text-gray-500" strokeWidth={1.5} />
              </div>
            </div>
          </div>

          {/* Text */}
          <div className="space-y-4 ">
            <h2 className={`text-3xl font-normal text-gray-600/90 font-serif`}>
              No Quiz Yet
            </h2>
            <p className="text-[0.95rem] text-gray-500 max-w-md mx-auto leading-relaxed">
              Test your understanding of this video by generating an AI-powered quiz. 
              Questions will be tailored to the content you&apos;ve watched.
            </p>
          </div>

            {/* Features */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 py-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Target className="w-4 h-4 text-gray-500" />
              <span>Topic-based</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-gray-300" />
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Brain className="w-4 h-4 text-gray-500" />
              <span>AI-generated</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-gray-300" />
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Sparkles className="w-4 h-4 text-gray-500" />
              <span>Instant feedback</span>
            </div>
            </div>

          {/* Button */}
          <div className="pt-4">
            <button
              onClick={handleGenerateQuiz}
              disabled={generateQuizMutation.isPending}
              className={`
                px-8 py-3.5 rounded-full font-medium transition-all duration-200
                flex items-center gap-2 mx-auto
                ${generateQuizMutation.isPending
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                  : 'button-color text-white hover:shadow-lg hover:scale-105 active:scale-100'
                }
              `}
            >
              {generateQuizMutation.isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                  <span>Generating Quiz...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-5 h-5" />
                  <span>Generate Quiz</span>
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