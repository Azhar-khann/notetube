'use client'
import { useEffect, useRef, useState } from "react"
import { ResizableHandle, ResizablePanel } from "@/app/external/components/resizable"
import YoutubeVideo from "./youtubeVideo"
import Keypoints from "./keypoints"
import { TimestampNotes } from "./timestampNotes"
import { useParams } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { fetchKeypoints, createKeypoints } from "@/lib/apicalls"
import { EmptyKeypoints } from "./emptyKeypoints"
import { MutationStateManager } from '@/lib/utils'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/app/external/components/tabs"

export function VideoKeypointsWrapper() {
  const playerRef = useRef<HTMLIFrameElement>(null);
  const [youtubePlayer, setYoutubePlayer] = useState<any>(null); // Store player instance
  const params = useParams();
  const queryClient = useQueryClient();
  const mutationState = new MutationStateManager(queryClient);
  
  // UI state
  const [activeTab, setActiveTab] = useState("keypoints");
  
  const videoId = params.videoId === 'undefined' ? undefined : params.videoId as string;
  const collectionId = params.collectionId === 'undefined' ? undefined : params.collectionId as string;

  // Fetch AI keypoints
  const { data, isLoading } = useQuery({
    queryKey: ['keypoints'],
    queryFn: () => fetchKeypoints({ collectionId: collectionId!, videoId: videoId! }),
    enabled: Boolean(collectionId && videoId)
  });

  const createKeypointsMutation = useMutation({
    mutationFn: createKeypoints,
    onSuccess: (data) => {
      queryClient.setQueryData(['keypoints'], data);
      mutationState.setState("keypoints", false);
    },
  });

  const handleGenerateKeypoints = () => {
    if (collectionId && videoId) {
      mutationState.setState("keypoints", true);
      createKeypointsMutation.mutate({ collectionId, videoId });
    }
  };

  const keypoints = data?.keypoints;
  const youtubeVideoId = data?.youtubeVideoId;
  const isCreateKeypointsPending = mutationState.getState("keypoints");

  // Handle when YouTube player is ready
  const handlePlayerReady = (player: any) => {
    setYoutubePlayer(player);
    console.log("YouTube player is ready!");
  };

  // Function to handle seeking to a specific time
  const handleTimeStampClick = (timeInSeconds: number) => {
    if (youtubePlayer) {
      youtubePlayer.seekTo(timeInSeconds, true);
    }
  };

  // getCurrentTime function
  const getCurrentTime = async (): Promise<number> => {
  if (!youtubePlayer) {
    return 0;
  }
  
  try {
    // Get current time
    const currentTime = youtubePlayer.getCurrentTime();
    
    // Pause the video
    youtubePlayer.pauseVideo();
    
    console.log("Video paused at:", currentTime);
    
    return currentTime;
  } catch (error) {
    console.error("Error getting current time:", error);
    return 0;
  }
};

  return (
    <>
      <ResizablePanel defaultSize={50}>
        <div className="h-[93%] p-0 m-3 border border-gray-300 bg-gray-100 rounded-lg shadow-sm hover:shadow-lg">
          <div className="h-full">
            <YoutubeVideo 
              playerRef={playerRef} 
              youtubeVideoId={youtubeVideoId} 
              onPlayerReady={handlePlayerReady}
            />
          </div>
        </div>
      </ResizablePanel>

      <ResizableHandle withHandle className="m-1" style={{ width: '100%', height: '2px' }} />

      <ResizablePanel defaultSize={50}>
        <div className="h-[95%] p-0 border border-gray-300 rounded-lg bg-white m-3 shadow-md hover:shadow-xl overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full h-full flex flex-col">
            <div className="">
              <TabsList className="h-12 mx-4 mt-2">
                <TabsTrigger 
                  value="keypoints" 
                  className="relative data-[state=active]:text-blue-700 data-[state=active]:after:absolute data-[state=active]:after:left-0 data-[state=active]:after:bottom-0 data-[state=active]:after:w-full data-[state=active]:after:h-0.5 data-[state=active]:shadow-none data-[state=active]:after:bg-blue-600"
                >
                  AI Keypoints
                </TabsTrigger>
                <TabsTrigger 
                  value="user-notes" 
                  className="relative data-[state=active]:text-amber-700 data-[state=active]:after:absolute data-[state=active]:after:left-0 data-[state=active]:after:bottom-0 data-[state=active]:after:w-full data-[state=active]:after:h-0.5 data-[state=active]:shadow-none data-[state=active]:after:bg-amber-600"
                >
                  My Notes
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="keypoints" className="flex-1 overflow-auto">
              {data?.keypoints?.length === 0 ? (
                <EmptyKeypoints onGenerate={handleGenerateKeypoints} isGenerating={isCreateKeypointsPending} />
              ) : (
                <Keypoints
                  handleTimeStampClick={handleTimeStampClick}
                  Keypoints={keypoints || []}
                  isLoading={isLoading}
                />
              )}
            </TabsContent>

            <TabsContent value="user-notes" className="flex-1 overflow-hidden">
              {collectionId && videoId && (
                <TimestampNotes 
                  videoId={videoId}
                  collectionId={collectionId}
                  handleTimestampClick={handleTimeStampClick}
                  getCurrentTime={getCurrentTime}
                />
              )}
            </TabsContent>
          </Tabs>
        </div>
      </ResizablePanel>
    </>
  );
}