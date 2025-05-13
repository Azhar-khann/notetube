'use client'
import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { generateSummary, fetchSummary, regenerateSummary } from '@/lib/apicalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { EmptyState } from '@/app/components/Emptystate';
import ContentViewer from '@/app/components/ContentViewer';
import { LoadingSpinner } from '@/app/components/LoadingSpinner';
import { useParams } from "next/navigation"
import { MutationStateManager } from '@/lib/utils';

export default function Summary() {
	const { toast } = useToast()
	const queryClient = useQueryClient();
	const { collectionId, videoId } = useParams() as { collectionId: string, videoId: string }
	const mutationState = new MutationStateManager(queryClient);

	const handleGenerateNotes = () => {
		mutationState.setState("summary", true);
		mutation.mutate();
	} ;
    const handleRegenerateSummary = () => {
		mutationState.setState("regenerateSummary", true);
		regenerateMutation.mutate();
	};
 
	
	const {data, isLoading: isLoadingInitial} = useQuery({
		queryKey: ['summary'],
		queryFn: () => fetchSummary({collectionId, videoId }),
		retry:1
	})

	const mutation = useMutation({
        mutationFn: () => generateSummary({ collectionId, videoId }),  
        onSuccess: (data) => {
			mutationState.setState("summary", false);
            queryClient.setQueryData(['summary'], data);
            
        },
		onError: () => {
            toast({
                variant: "destructive",
                title: "There was a problem generating Summary",
                description: "Please try again.",
                                
            })
            
        }      
    })


	const regenerateMutation = useMutation({
        mutationFn: () => regenerateSummary({collectionId, videoId }),  
        onSuccess: (data) => {
            queryClient.setQueryData(['summary'], data);
			mutationState.setState("regenerateSummary", false);
            toast({
                title: "Summary regenerated successfully",
                description: "Your summary has been updated with new content.",
            });
        },
        onError: () => {
            toast({
                variant: "destructive",
                title: "Failed to regenerate summary",
                description: "Please try again later.",
            });
        }
    });

	const issummaryPending = mutationState.getState("summary");
	const isRegenerateSummaryPending = mutationState.getState("regenerateSummary");
	

    return (

		<div className='h-[91vh]'>
			{ isLoadingInitial ? 
				<LoadingSpinner />
				: !data ? 
				<EmptyState onGenerate={handleGenerateNotes}  loading = {issummaryPending} 
				title="No Summary Generated Yet" 
				description='Click the button below to start generating your personalized summary' 
				loadingText = "Generating Summary..." 
				buttonText = "Generate Summary"
				loadingDescription="Please be patient. Summary generation can take anywhere from 30 seconds to 6 minutes, depending on the video length."
				/>
				: 
				<ContentViewer 
				notes={data} 
				className='w-[70%]' 
				onRegenerate={handleRegenerateSummary}
				isRegenerating={isRegenerateSummaryPending}
				contentType="summary" // Specify content type here
				/>
				
			}
		</div>
					
    );
}