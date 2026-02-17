'use client'
import { IconList, IconNote, IconPlus, IconAlertCircle } from '@tabler/icons-react';
import YoutubeVideo from './components/YoutubeVideo'
import ChaptersTab from './components/ChaptersTab'
import TimestampNotes from './components/TimestampNotes';
import VideoProcessingLoader from './components/VideoProcessingLoader';
import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { fetchCollection, fetchVideo } from './apiCalls';
import { fetchActiveTasks } from '@/app/shared/apiCalls/generationTasks';
import { Noto_Serif } from 'next/font/google';

interface LessonContentProps {
  collectionId: string;
  videoId: string;
}

const notoSerif = Noto_Serif({
  weight: ['400','500','600','700'],
  subsets: ['latin'],
});

// Convert seconds to HH:MM:SS, H:MM:SS, or MM:SS format
export function formatTimestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours >= 10) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  } else if (hours >= 1) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  } else {
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

// Convert seconds to MM:SS format
function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function LessonContent({ collectionId, videoId }: LessonContentProps) {
  const [activeTab, setActiveTab] = useState<'keypoints' | 'notes'>('keypoints');
  const [showAddNote, setShowAddNote] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [player, setPlayer] = useState<any>(null);
  const [currentVideoTime, setCurrentVideoTime] = useState<number>(0);
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  // Fetch collection metadata
  const { data: collection, isLoading: collectionLoading } = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchCollection(token, collectionId);
    },
  });

  // Fetch video details
  const { data: video, isLoading: videoLoading, error: videoError, refetch: refetchVideo } = useQuery({
    queryKey: ['video', collectionId, videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchVideo(token, collectionId, videoId);
    },
    retry: false,
  });

  const isLoading = collectionLoading || videoLoading;
  const isProcessing = !!video && video.status !== 'processed';

  // Poll for active process_video task
  const { data: processTasks } = useQuery({
    queryKey: ['generation-tasks', 'process_video', videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { tasks: [] };
      return fetchActiveTasks(token, 'process_video', videoId);
    },
    enabled: isProcessing,
    refetchInterval: (query) => {
      const tasks = query.state.data?.tasks || [];
      return tasks.some((t: { status: string }) => t.status === 'processing') ? 3000 : false;
    },
  });

  const processTask = processTasks?.tasks?.find((t: { status: string }) => t.status === 'processing');

  // Detect processing completion → refetch video
  useEffect(() => {
    const completedTask = processTasks?.tasks?.find((t: { status: string }) => t.status === 'completed');
    if (completedTask) {
      queryClient.invalidateQueries({ queryKey: ['video', collectionId, videoId] });
      queryClient.invalidateQueries({queryKey:['collection-videos',collectionId]})
    }
  }, [processTasks, collectionId, queryClient, videoId]);

  // Function to seek to timestamp (now accepts seconds)
  const seekToTimestamp = (seconds: number) => {
    if (!player) return;

    // Seek to the time and play
    player.seekTo(seconds, true);
    player.playVideo();
  };

  // Handle add note button click - pause video
  const handleAddNoteClick = () => {
    if (player && typeof player.pauseVideo === 'function') {
      player.pauseVideo();
    }
    setActiveTab('notes');
    setShowAddNote(true);
  };

  if (isLoading) {

    // For processed videos, show nothing while loading (faster perceived load)
    return null;
  }

  if (videoError) {
    return (
      <div className="space-y-6">
        <div className="aspect-video rounded-xl bg-gradient-to-br  flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-md">
            <div className="w-16 h-16  rounded-full flex items-center justify-center mx-auto">
              <IconAlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Processing Failed</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                We encountered an error while processing this video. Our AI service may be temporarily unavailable.
              </p>
            </div>
            <button
              onClick={() => refetchVideo()}
              className="px-6 py-2.5 button-color hover:bg-red-700 text-white text-sm font-medium rounded-full transition-colors inline-flex items-center gap-2"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!video) return null;

  if (!collection) return null;

  const progress = video.watchProgress
    ? Math.floor((video.watchProgress / video.duration) * 100)
    : 0;


  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {/* Video Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className={`${notoSerif.className} font-medium text-[1.3rem] line-clamp-1 text-gray-500 leading-tight `}>
              {video.title.replace(/\b[A-Z]{2,}\b/g, (word) => word.charAt(0) + word.slice(1).toLowerCase())}
            </h2>
            {!isProcessing && (
              <>
                <p className="text-xs font-medium inline-flex items-center gap-2 text-gray-500 mt-2">
                  <span className="px-2 py-0.5 bg-gray-100 rounded-full">{formatTime(video.duration)}</span>
                  <span className="text-gray-300">•</span>
                  <span>{video.topics.length} Topics</span>
                </p>
                <p className="text-sm text-gray-600 leading-relaxed mt-2">
                  {video.description}
                </p>
              </>
            )}
            {isProcessing && (
              <p className="text-xs font-medium inline-flex items-center gap-2 text-gray-500 mt-2">
                <span className="px-2 py-0.5 bg-gray-100 rounded-full">{formatTime(video.duration)}</span>
              </p>
            )}
          </div>

          {/* Progress Bars — only show for processed videos */}
          {!isProcessing && (
            <div className="flex flex-col items-center ml-6">
              <span className="text-xs font-semibold text-gray-700 mb-2 animate-fade-in">
                {progress >= 95 ? 100 : progress}%
              </span>
              <div className="flex flex-col gap-1 w-8">
                {/* Bar 4: 75-100% - Green (Top) */}
                <div
                  className="h-2 rounded-full bg-gray-200 overflow-hidden animate-slide-in"
                  style={{ animationDelay: '0ms' }}
                >
                  <div
                    className="h-full bg-[#00C49F] transition-all duration-500 ease-out"
                    style={{
                      width: progress <= 75
                        ? '0%'
                        : `${Math.min(((progress - 75) / 25) * 100, 100)}%`
                    }}
                  />
                </div>

                {/* Bar 3: 50-75% - Yellow */}
                <div
                  className="h-2 rounded-full bg-gray-200 overflow-hidden animate-slide-in"
                  style={{ animationDelay: '100ms' }}
                >
                  <div
                    className="h-full bg-[#FFBB28] transition-all duration-500 ease-out"
                    style={{
                      width: progress <= 50
                        ? '0%'
                        : `${Math.min(((progress - 50) / 25) * 100, 100)}%`
                    }}
                  />
                </div>

                {/* Bar 2: 25-50% - Orange */}
                <div
                  className="h-2 rounded-full bg-gray-200 overflow-hidden animate-slide-in"
                  style={{ animationDelay: '200ms' }}
                >
                  <div
                    className="h-full bg-[#FF8042] transition-all duration-500 ease-out"
                    style={{
                      width: progress <= 25
                        ? '0%'
                        : `${Math.min(((progress - 25) / 25) * 100, 100)}%`
                    }}
                  />
                </div>

                {/* Bar 1: 0-25% - Blue (Bottom) */}
                <div
                  className="h-2 rounded-full bg-gray-200 overflow-hidden animate-slide-in"
                  style={{ animationDelay: '300ms' }}
                >
                  <div
                    className="h-full bg-[#0088FE] transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min((progress / 25) * 100, 100)}%`
                    }}
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center animate-fade-in">Watched</p>
            </div>
          )}

        </div>

        {/* Video Player */}
        <div className="aspect-video rounded-xl overflow-hidden bg-gray-900  ">
          <YoutubeVideo
            playerRef={playerRef}
            youtubeVideoId={video.youtubeId}
            collectionId={collectionId}
            videoId={video.id}
            watchProgress={video.watchProgress}
            onPlayerReady={(playerInstance) => {
              console.log('player ready');
              setPlayer(playerInstance);
            }}
            onTimeUpdate={setCurrentVideoTime}
          />
        </div>
      </div>

      {/* Processing loader — replaces tabs while video is being processed */}
      {isProcessing ? (
        <VideoProcessingLoader
          currentStep={processTask?.currentStep ?? null}
          stepUpdatedAt={processTask?.updatedAt ?? null}
        />
      ) : (
        /* Tabbed Section */
        <div className="">
          {/* Tab Headers */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center overflow-x-auto">
            <button
              onClick={() => setActiveTab('keypoints')}
              className={`flex items-center gap-2 px-3 py-2 rounded-full font-medium transition-colors whitespace-nowrap text-sm sm:text-base ${
                activeTab === 'keypoints'
                ? 'button-color text-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-stone-100'
              }`}
            >
              <IconList className="w-4 h-4" strokeWidth={2} />
              Key Topics
              {video.topics.length > 0 && (
                <span className={`px-2 py-0.5 text-xs rounded-full bg-white/60 text-gray-700 font-medium`}>
                {video.topics.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('notes')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition-colors ml-2 whitespace-nowrap text-sm sm:text-base ${
                activeTab === 'notes'
                ? 'button-color text-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-stone-100'
              }`}
            >
              <IconNote className="w-4 h-4" strokeWidth={2} />
              My Notes
            </button>
            </div>

            <button
            onClick={handleAddNoteClick}
            className="flex items-center  gap-1 px-3 py-2 hover:bg-gray-100 text-gray-600 text-sm font-medium rounded-full transition-colors w-full sm:w-auto"
            >
            <IconPlus className="w-4 h-4" strokeWidth={3} />
            Add Note
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-2 sm:p-4">
            {activeTab === 'keypoints' && (
            <ChaptersTab
              topics={video.topics}
              onSeekTo={seekToTimestamp}
              currentVideoTime={currentVideoTime}
            />
            )}

            {activeTab === 'notes' && (
            <TimestampNotes
              videoId={video.id}
              showAddNote={showAddNote}
              onToggleAddNote={setShowAddNote}
              onSeekTo={seekToTimestamp}
              currentVideoTime={currentVideoTime}
            />
            )}
          </div>
        </div>
      )}
    </div>
  );
}