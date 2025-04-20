'use client'
import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { generateNotes, fetchNotes, regenerateNotes } from '@/lib/apicalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { EmptyState } from '@/app/components/emptystate';
import ContentViewer from '@/app/components/contentViewer';
import { LoadingSpinner } from '@/app/components/loadingSpinner';
import { useParams } from "next/navigation"
import { MutationStateManager } from '@/lib/utils';


export default function Notes() {
	const { toast } = useToast()
	const queryClient = useQueryClient();
	const { collectionId, videoId } = useParams() as { collectionId: string, videoId: string }
	const mutationState = new MutationStateManager(queryClient);

	const handleGenerateNotes = () => {
		mutationState.setState("notes", true);
		mutation.mutate();
	} 
	const handleRegenerateNotes = () =>{
		mutationState.setState("regenerateNotes", true);
		regenerateMutation.mutate();
	} 
	
	const {data, isLoading: isLoadingInitial} = useQuery({
		queryKey: ['notes'],
		queryFn: () => fetchNotes({ collectionId, videoId }),
		retry:1
	})

	const mutation = useMutation({
        mutationFn: () => generateNotes({collectionId, videoId }),  
        onSuccess: (data) => {
			mutationState.setState("notes", false);
            queryClient.setQueryData(['notes'], data);
            
        },
		onError: () => {
			mutationState.setState("notes", false);
            toast({
                variant: "destructive",
                title: "There was a problem generating Notes",
                description: "Please try again.",
                                
            })
            
        }      
		
    });


	const regenerateMutation = useMutation({
        mutationFn: () => regenerateNotes({ collectionId, videoId }),  
        onSuccess: (data) => {
			mutationState.setState("regenerateNotes", false);
            queryClient.setQueryData(['notes'], data);
            toast({
                title: "Notes regenerated successfully",
                description: "Your notes have been updated with new content.",
            });
        },
        onError: () => {
			mutationState.setState("regenerateNotes", false);
            toast({
                variant: "destructive",
                title: "Failed to regenerate notes",
                description: "Please try again later.",
            });
        }
    });

	const isnotesPending = mutationState.getState("notes");
	const isRegenerateNotesPending = mutationState.getState("regenerateNotes");
	

    return (

		<div className='h-[91vh]'>
			{ isLoadingInitial ? 
				<LoadingSpinner />
				: !data ? 
				<EmptyState onGenerate={handleGenerateNotes}  loading = {isnotesPending} 
				title="No Notes Generated Yet" 
				description='Click the button below to start generating your personalized notes' 
				loadingText = "Generating Notes..." 
				buttonText = "Generate Notes"
				loadingDescription="Please be patient. Note generation can take anywhere from 30 seconds to 10 minutes, depending on the video length."
				/>
				: 
				<ContentViewer
				notes={data}
				onRegenerate={handleRegenerateNotes}
				isRegenerating={isRegenerateNotesPending}
				contentType="notes" // Optional since it's the default
				/>
				
			}
		</div>
					
    );
}