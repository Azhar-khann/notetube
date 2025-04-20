'use client'
import { useRef} from "react"
import { ResizableHandle, ResizablePanel } from "@/app/external/components/resizable"
import YoutubeVideo from "./youtubeVideo"
import Keypoints from "./keypoints"
import { useParams } from "next/navigation"
import { useQuery , useMutation, useQueryClient} from "@tanstack/react-query"
import { fetchKeypoints, createKeypoints } from "@/lib/apicalls"
import { EmptyKeypoints } from "./emptyKeypoints"
import { MutationStateManager } from '@/lib/utils';

  
export function VideoKeypointsWrapper(){
    const playerRef = useRef<HTMLIFrameElement>(null);
    const params = useParams();
    const queryClient = useQueryClient()
    const mutationState = new MutationStateManager(queryClient);


    const videoId = params.videoId === 'undefined' ? undefined: params.videoId as string; 
    const collectionId = params.collectionId === 'undefined' ? undefined : params.collectionId as string;
    

    const { data, isLoading } = useQuery({
        queryKey: ['keypoints'],
        queryFn: () => fetchKeypoints({collectionId:collectionId!, videoId:videoId! }),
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
            createKeypointsMutation.mutate({collectionId,videoId});
        }
    };
  

    const keypoints = data?.keypoints;
    const youtubeVideoId = data?.youtubeVideoId;
    const isCreateKeypointsPending = mutationState.getState("keypoints");


  // Function to handle seeking to a specific time
    const handleTimeStampClick = (timeInSeconds: number) => {
        if (playerRef.current) {
       
            playerRef.current.contentWindow?.postMessage(
                JSON.stringify({
                event: "command",
                func: "seekTo",
                args: [timeInSeconds, true]
                }),
                "*"
            );
        }
    };

    return (
        <>
          <ResizablePanel defaultSize={50}>        
                <div className=" h-[93%] p-0 m-3 border  border-gray-300 bg-gray-100 rounded-lg shadow-sm hover:shadow-lg ">
                    <div className=" h-full">
                        <YoutubeVideo playerRef={playerRef} youtubeVideoId={youtubeVideoId}/>                                   
                    </div>       
                </div>
            </ResizablePanel>

            <ResizableHandle withHandle className="m-1"  style={{ width: '100%', height:'2px'}}/>

            <ResizablePanel defaultSize={50}>
                <div className="h-[95%] p-0 border border-gray-300 rounded-lg bg-white m-3 shadow-md hover:shadow-xl">
                    <div className= "w-full h-full  ">

                        {data?.keypoints?.length === 0 ? 
                            <EmptyKeypoints onGenerate={handleGenerateKeypoints} isGenerating={isCreateKeypointsPending}/>
                            :
                            <Keypoints 
                                handleTimeStampClick={handleTimeStampClick}
                                Keypoints={keypoints || []}
                                isLoading={isLoading }
                            />
                        }

                    </div>
                </div>
            </ResizablePanel>
        </>
    )
}