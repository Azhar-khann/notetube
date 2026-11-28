'use client'
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { Video } from '../types';
import { ChevronLeft, ChevronRight, Menu } from 'lucide-react';

interface Tab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface TopBarProps {
  videos: Video[];
  tabs: Tab[];
  setMobileSidebarOpen: (v: boolean) => void;
  currentVideoProcessed?: boolean;
}

export default function TopBar({ videos, tabs, setMobileSidebarOpen, currentVideoProcessed = true }: TopBarProps) {
  const params = useParams();
  const pathname = usePathname();
  
  const collectionId = params.collectionId as string;
  const currentVideoId = params.videoId as string;
  
  const pathSegments = pathname.split('/');
  const lastSegment = pathSegments[pathSegments.length - 1];
  const currentTab = tabs.some(tab => tab.id === lastSegment) ? lastSegment : 'lesson';
  
  const currentVideoIndex = videos.findIndex(v => v.id === currentVideoId);
  
  const canPrev = currentVideoIndex > 0;
  const canNext = currentVideoIndex < videos.length - 1;
  const prevVideo = canPrev ? videos[currentVideoIndex - 1] : null;
  const nextVideo = canNext ? videos[currentVideoIndex + 1] : null;
  const prevVideoId = prevVideo?.id || null;
  const nextVideoId = nextVideo?.id || null;

  const isStudyGuide = pathname.includes('/study-guide');

  return (
    <div className="flex items-center justify-between px-4 sm:px-6 lg:pr-8 lg:pl-4 pt-4 sm:pt-5 pb-2 gap-2 4xl:gap-10">
      <div className="flex items-center gap-2">
        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="lg:hidden p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Menu className="w-5 h-5 text-gray-600" />
        </button>

        <Link
          href="/library"
          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all"
        >
          <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Back</span>
        </Link>
      </div>

      {!isStudyGuide && currentVideoId && (
        <div className="flex items-center gap-1 sm:gap-2 md:gap-4 p-0.5 sm:p-1 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => {
            const isDisabled = !currentVideoProcessed && tab.id !== 'lesson';

            if (isDisabled) {
              return (
                <span
                  key={tab.id}
                  className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap flex-shrink-0 opacity-40 cursor-not-allowed text-gray-400"
                >
                  <tab.icon className="w-4 h-4 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </span>
              );
            }

            return (
              <Link
                key={tab.id}
                href={
                  tab.id === 'lesson'
                    ? `/collection/${collectionId}/video/${currentVideoId}`
                    : `/collection/${collectionId}/video/${currentVideoId}/${tab.id}`
                }
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                  currentTab === tab.id
                    ? 'button-color text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-4 h-4 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      )}

      {!isStudyGuide && currentVideoId ? (
        <div className="flex items-center gap-1 sm:gap-2">
          {canPrev && prevVideoId && prevVideo ? (
            <Link
              href={
                currentTab === 'lesson'
                  ? `/collection/${collectionId}/video/${prevVideoId}?processed=${prevVideo.processed}`
                  : `/collection/${collectionId}/video/${prevVideoId}/${currentTab}?processed=${prevVideo.processed}`
              }
              className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 hover:bg-gray-200 rounded-full text-gray-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </Link>
          ) : (
            <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 opacity-50 rounded-full text-gray-600 cursor-not-allowed">
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          )}

          {canNext && nextVideoId && nextVideo ? (
            <Link
              href={
                currentTab === 'lesson'
                  ? `/collection/${collectionId}/video/${nextVideoId}?processed=${nextVideo.processed}`
                  : `/collection/${collectionId}/video/${nextVideoId}/${currentTab}?processed=${nextVideo.processed}`
              }
              className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 hover:bg-gray-200 rounded-full text-gray-600 transition-colors"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </Link>
          ) : (
            <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 opacity-50 rounded-full text-gray-600 cursor-not-allowed">
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          )}
        </div>
      ) : (
        <div></div>
      )}
    </div>
  );
}