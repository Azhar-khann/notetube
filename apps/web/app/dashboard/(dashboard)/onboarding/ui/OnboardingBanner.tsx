'use client'
import { useState } from 'react';
import { X, Play } from 'lucide-react';
import { useUser } from '@clerk/nextjs';
import { completeOnboarding } from '@/app/dashboard/(dashboard)/onboarding/actions/onboarding';
import { ReloadIcon } from '@radix-ui/react-icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/app/external/components/dialog";

export function OnboardingBanner() {
  const [showVideo, setShowVideo] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const { user } = useUser();

  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      const result = await completeOnboarding();
      if (result.success) {
        // Reload user data to get updated metadata
        await user?.reload();
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
    }
    setIsCompleting(false);
    setShowVideo(false);
  };

  const handleDismiss = async () => {
    await handleComplete();
  };

  return (
    <>
      {/* Onboarding Banner */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-gray-200 rounded-lg p-3 sm:p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          {/* Content Section */}
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 bg-gray-700 rounded-full flex-shrink-0">
              <Play className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Welcome to Notetube! 🎉</h3>
              <p className="text-xs sm:text-sm text-gray-600 mt-1 sm:mt-0">
                Watch our quick introduction to get started with your Youtube learning journey
              </p>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-2 flex-shrink-0">
            <button
              onClick={() => setShowVideo(true)}
              disabled={isCompleting}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 flex-1 sm:flex-none"
            >
              <span className="hidden sm:inline">Watch Guide</span>
              <span className="sm:hidden">Watch</span>
            </button>
            <button
              onClick={handleDismiss}
              disabled={isCompleting}
              className="p-1.5 sm:p-2 text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 relative flex-shrink-0"
              title="Dismiss"
            >
              {isCompleting ? (
                <ReloadIcon className="h-4 w-4 sm:h-5 sm:w-5 animate-spin text-gray-600" />
              ) : (
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Video Modal */}
      <Dialog open={showVideo} onOpenChange={setShowVideo}>
        <DialogContent className="max-w-[95vw] sm:max-w-4xl mx-4 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Getting Started with Notetube</DialogTitle>
          </DialogHeader>
          
          <div className="aspect-video w-full">
            <iframe 
              width="100%" 
              height="100%"
              src="https://www.youtube.com/embed/PKRYE7q_wZg"
              title="Notetube Introduction Guide"
              className="w-full h-full rounded-lg"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
          
          <div className="flex justify-center  mt-4">
            <button
              onClick={handleComplete}
              disabled={isCompleting}
              className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors disabled:opacity-50 flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              {isCompleting && <ReloadIcon className="h-4 w-4 animate-spin" />}
              <span className="hidden sm:inline">
                {isCompleting ? 'Completing...' : 'Got it! Mark as Complete'}
              </span>
              <span className="sm:hidden">
                {isCompleting ? 'Completing...' : 'Got it!'}
              </span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}