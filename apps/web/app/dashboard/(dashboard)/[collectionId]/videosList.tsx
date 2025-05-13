'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import VideoCard from './videoCard'
import { VideoItem } from './videoItem' // We'll create this component
import { deleteVideo, updateVideo, Video, pinVideo } from '@/lib/apicalls'
import { ListLoading } from '@/app/components/DashboardLoading'
import { useToast } from "@/app/external/hooks/use-toast"
import { useParams } from 'next/navigation';
import EmptyVideos from '@/app/components/EmptyCollectionVideoCard'

// Match the collections component interface pattern
interface VideoListProps {
  videos: Video[];
  viewType?: 'grid' | 'list';
  isLoading?: boolean;
}

export function VideoList({ 
  videos, 
  viewType = 'grid', 
  isLoading = false,
}: VideoListProps) {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { collectionId } = useParams();

    const updateVideoMutation = useMutation({
        mutationFn: updateVideo,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['videos'] });
            toast({
                title: "Success",
                description: "Video updated successfully",
            });
        },
        onError: () => {
            toast({
                title: "Error",
                description: "Failed to update video",
                variant: "destructive",
            });
        },
    });

    const pinVideoMutation = useMutation({
        mutationFn: pinVideo,
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['videos'] });
          toast({
            title: "Success",
            description: "Video pin status updated",
          });
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to update pin status",
            variant: "destructive",
          });
        },
    });

    const deleteVideoMutation = useMutation({
        mutationFn: deleteVideo,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['videos'] });
            toast({
                title: "Success",
                description: "Video deleted successfully",
            });
        },
        onError: () => {
            toast({
                title: "Error",
                description: "Failed to delete video",
                variant: "destructive",
            });
        },
    });

    const handleEdit = async (collectionId: string, videoId: string, title: string, description: string, pinned:boolean) => {
        await updateVideoMutation.mutateAsync({
            collectionId,
            videoId,
            title,
            description,
            pinned: pinned 
        });
    };

    const handleTogglePin = async (collectionId: string, videoId: string, pinned: boolean) => {
        await pinVideoMutation.mutateAsync({
          collectionId,
          videoId,
          pinned
        });
    };
      

    const handleDelete = async (collectionId: string, videoId: string) => {
        await deleteVideoMutation.mutateAsync({
            collectionId,
            videoId,
        });
    };


    // Loading state
    if (isLoading) {
        return <ListLoading />;
    }

    // Empty state
    if (videos.length === 0) {
        return (
            <div className="">
                <EmptyVideos type="video"/>
            </div>
        );
    }

    // Grid view
    if (viewType === 'grid') {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 3xl:grid-cols-5 gap-x-10 gap-y-16 place-items-center lg:place-items-start">
                {videos.map((video) => (
                    <div 
                        className="w-full max-w-[500px] md:max-w-[300px]" 
                        key={video.id} 
                        style={{ cursor: 'pointer' }}
                    >
                        <VideoCard
                            video={video}
                            handleEdit={handleEdit}
                            handleTogglePin={handleTogglePin}
                            handleDelete={handleDelete}
                            isEditLoading={updateVideoMutation.isPending}
                            isDeleteLoading={deleteVideoMutation.isPending}
                            isPinLoading={pinVideoMutation.isPending}
                        />
                        
                    </div>
                ))}
                
            </div>
        );
    }
    
    // List view
    return (
        <div className="flex flex-col gap-3">
            {videos.map((video) => (
                <div key={video.id} className="w-full">
                    <VideoItem
                        video={video}
                        collectionId={collectionId as string}
                        handleEdit={handleEdit}
                        handleTogglePin={handleTogglePin}
                        handleDelete={handleDelete}
                        isEditLoading={updateVideoMutation.isPending}
                        isDeleteLoading={deleteVideoMutation.isPending}
                        isPinLoading={pinVideoMutation.isPending}
                    />
                </div>
            ))}
        </div>
    );
}