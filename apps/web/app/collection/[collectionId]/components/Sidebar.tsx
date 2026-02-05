'use client'
import { Collection, Video } from '../types';
import { IconBook, IconLibrary } from '@tabler/icons-react';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AddVideoButton from '@/app/components/AddVideoButton';

interface SidebarProps {
  collection: Collection;
  videos: Video[];
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (v: boolean) => void;
}

// Helper function to format seconds to MM:SS
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function Sidebar({ 
  collection, 
  videos, 
  expanded, 
  setExpanded,
  mobileSidebarOpen,
  setMobileSidebarOpen 
}: SidebarProps) {
  const params = useParams();
  
  const collectionId = params.collectionId as string;
  const currentVideoId = params.videoId as string;
  
  const isVideoActive = (videoId: string) => currentVideoId === videoId;

  return (
    <>
      {/* Desktop Sidebar - UNCHANGED */}
      <div
        className="hidden lg:block fixed top-0 left-0 h-screen transition-all duration-300"
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
      >
        <div className={`h-full transition-all duration-300 overflow-hidden ${
          expanded 
            ? 'w-72 border-r border-gray-100 ' 
            : 'w-16 border-r border-gray-100'
        }`}>
          
          {/* Header */}
          <div className="p-4 border-b mt-4 border-gray-100">
            {expanded ? (
              <div className={`transition-opacity duration-300 ${expanded ? 'opacity-100' : 'opacity-0'}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br button-color flex items-center justify-center flex-shrink-0">
                    <IconLibrary className="w-5 h-5 text-white" strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <h3 className="text-sm font-semibold text-[#47566b] leading-tight whitespace-nowrap overflow-hidden text-ellipsis">
                      {collection.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5 whitespace-nowrap">
                      {collection.videoCount} videos • {collection.subject}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br button-color flex items-center justify-center">
                  <IconLibrary className="w-4 h-4 text-white" strokeWidth={2} />
                </div>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex flex-col h-[calc(100%-80px)]">
            {/* Add Video Button */}
            <div className="p-4 border-b border-gray-50">
              <AddVideoButton 
                variant="sidebar" 
                collectionId={collectionId}
                expanded={expanded}
              />
            </div>

            {/* Study Guide - Disabled */}
            <div className="p-4 border-b border-gray-100">
              <div className={`relative w-full transition-all duration-200 ${
                  expanded 
                    ? 'rounded-full p-3 bg-gray-50 border border-gray-200 opacity-60 cursor-not-allowed' 
                    : 'flex justify-center'
                }`}>
                {expanded ? (
                  <>
                    <div className={`flex items-center gap-3 transition-opacity duration-300 ${expanded ? 'opacity-100' : 'opacity-0'}`}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-200 text-gray-400 flex-shrink-0">
                        <IconBook className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <div className="text-left flex-1 overflow-hidden">
                        <p className="text-sm font-medium whitespace-nowrap text-gray-500">
                          Study Guide
                        </p>
                        <p className="text-xs text-gray-400 whitespace-nowrap">Course overview</p>
                      </div>
                    </div>
                    <div className="absolute top-1/2 right-3 -translate-y-1/2">
                      <span className="text-[10px] font-semibold px-2 py-0.5 bg-orange-100 text-orange-600 rounded-full whitespace-nowrap">
                        Coming Soon
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#e7e5e473] text-gray-600">
                    <IconBook className="w-4 h-4" strokeWidth={2} />
                  </div>
                )}
              </div>
            </div>

            {/* Videos List */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-4">
                {expanded && (
                  <h4 className={`text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 transition-opacity duration-300 whitespace-nowrap text-ellipsis ${expanded ? 'opacity-100' : 'opacity-0'}`}>
                    Video Lessons
                  </h4>
                )}
                
                <div className="space-y-9">
                  {videos.map((video, index) => {
                    const active = isVideoActive(video.id);
                    const completed = video.completed;
                    const processed = video.processed;
                    
                    return (
                      <Link
                        key={video.id}
                        href={`/collection/${collectionId}/video/${video.id}?processed=${processed}`}
                        className={`group w-full transition-all duration-200 block ${
                          expanded 
                            ? `rounded-xl p-3 ${
                                active 
                                  ? 'bg-[#f4eede]' 
                                  :  'hover:bg-[#f3f1ee] border border-transparent hover:border-[#f3f1ee]'
                                    
                              }` 
                          : 'flex justify-center mb-3'
                        }`}
                      >
                        {expanded ? (
                          <div className={`flex items-start gap-3 transition-opacity duration-300 ${expanded ? 'opacity-100' : 'opacity-0'}`}>
                            <div
                              className={[
                                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors flex-shrink-0',
                                active && completed
                                  ? 'bg-green-500 text-white'
                                  : active
                                    ? 'bg-gray-600 text-white shadow-sm'
                                    : completed
                                      ? 'bg-green-500 text-white'
                                      : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200'
                              ].join(' ')}
                            >
                              {completed ? '✓' : index + 1}
                            </div>
                            <div className="text-left flex-1 w-full overflow-hidden">
                              <div className="flex items-center gap-2">
                                <p className={`text-sm font-medium leading-tight whitespace-nowrap overflow-hidden text-ellipsis flex-1 ${
                                  active ? 'text-gray-800' : 'text-gray-700'
                                }`}>
                                  {video.title}
                                </p>
                                {!processed && (
                                  <span className="text-[10px] px-1.5 py-0.5  text-orange-600 rounded-full font-semibold whitespace-nowrap flex-shrink-0">
                                    Unprocessed
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-gray-500 whitespace-nowrap">
                                  {formatDuration(video.duration)}
                                </span>
                                {completed && (
                                  <span className="text-xs text-green-600 font-medium whitespace-nowrap">Completed</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                            active
                              ? 'bg-gray-600 text-white shadow-sm'
                              : 'bg-[#e7e5e473] text-gray-600 group-hover:bg-gray-200'
                          }`}>
                            {index + 1}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar - NEW */}
      <div className={`lg:hidden fixed top-0 left-0 h-screen w-72 bg-white border-r border-gray-100 z-50 transition-transform duration-300 ${
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Header */}
        <div className="p-4 border-b mt-4 border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br button-color flex items-center justify-center flex-shrink-0">
                <IconLibrary className="w-5 h-5 text-white" strokeWidth={2} />
              </div>
              <div className="flex-1 min-w-0 overflow-hidden">
                <h3 className="text-sm font-semibold text-[#47566b] leading-tight whitespace-nowrap overflow-hidden text-ellipsis">
                  {collection.title}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5 whitespace-nowrap">
                  {collection.videoCount} videos • {collection.subject}
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1.5 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col h-[calc(100%-80px)]">
          {/* Add Video Button */}
          <div className="p-4 border-b border-gray-50">
            <AddVideoButton 
              variant="sidebar" 
              collectionId={collectionId}
              expanded={true}
            />
          </div>

          {/* Study Guide - Disabled */}
          <div className="p-4 border-b border-gray-100">
            <div className="relative w-full rounded-full p-3 bg-gray-50 border border-gray-200 opacity-60 cursor-not-allowed">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-200 text-gray-400 flex-shrink-0">
                  <IconBook className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="text-left flex-1 overflow-hidden">
                  <p className="text-sm font-medium whitespace-nowrap text-gray-500">
                    Study Guide
                  </p>
                  <p className="text-xs text-gray-400 whitespace-nowrap">Course overview</p>
                </div>
              </div>
              <div className="absolute top-1/2 right-3 -translate-y-1/2">
                <span className="text-[10px] font-semibold px-2 py-0.5 bg-orange-100 text-orange-600 rounded-full whitespace-nowrap">
                  Coming Soon
                </span>
              </div>
            </div>
          </div>

          {/* Videos List */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 whitespace-nowrap text-ellipsis">
                Video Lessons
              </h4>
              
              <div className="space-y-7">
                {videos.map((video, index) => {
                  const active = isVideoActive(video.id);
                  const completed = video.completed;
                  const processed = video.processed;
                  
                  return (
                    <Link
                      key={video.id}
                      href={`/collection/${collectionId}/video/${video.id}?processed=${processed}`}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={`group w-full transition-all duration-200 block rounded-xl p-3 ${
                        active 
                          ? 'bg-[#f4eede]' 
                          : processed
                            ? 'hover:bg-[#f3f1ee] border border-transparent hover:border-[#f3f1ee]'
                            : 'hover:bg-orange-50 border border-orange-100/50 hover:border-orange-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={[
                            'w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors flex-shrink-0',
                            active && completed
                              ? 'bg-green-500 text-white'
                              : active
                                ? 'bg-gray-600 text-white shadow-sm'
                                : completed
                                  ? 'bg-green-500 text-white'
                                  : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200'
                          ].join(' ')}
                        >
                          {completed ? '✓' : index + 1}
                        </div>
                        <div className="text-left flex-1 w-full overflow-hidden">
                          <div className="flex items-center gap-2">
                            <p className={`text-sm font-medium leading-tight whitespace-nowrap overflow-hidden text-ellipsis flex-1 ${
                              active ? 'text-gray-800' : 'text-gray-700'
                            }`}>
                              {video.title}
                            </p>
                            {!processed && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-orange-100 text-orange-600 rounded-full font-semibold whitespace-nowrap flex-shrink-0">
                                New
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-gray-500 whitespace-nowrap">
                              {formatDuration(video.duration)}
                            </span>
                            {completed && (
                              <span className="text-xs text-green-600 font-medium whitespace-nowrap">Completed</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}