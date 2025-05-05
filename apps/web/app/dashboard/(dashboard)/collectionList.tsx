'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CollectionCard } from './collectionCard'
import { updateCollection, deleteCollection, pinCollection } from '@/lib/apicalls'
import { useToast } from "@/app/external/hooks/use-toast"
import EmptyCollection from '@/app/components/EmptyCollectionVideoCard'
import { ListLoading } from '@/app/components/dashboardLoading'
import { collection } from '@/lib/apicalls'
import { CollectionItem } from './collectionItem'

// Update collectionListProps interface
interface collectionListProps {
  collections: collection[];
  viewType?: 'grid' | 'list'; // Restrict to literal types
  isLoading?: boolean;
}

export function CollectionList({ collections, viewType = 'grid', isLoading }: collectionListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();


  const updatecollectionMutation = useMutation({
    mutationFn: updateCollection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      toast({
        title: "Success",
        description: "collection updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update collection",
        variant: "destructive",
      });
    },
  });

  const pinCollectionMutation = useMutation({
    mutationFn: pinCollection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast({
        title: "Success",
        description: "Collection pin status updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update pin status",
        variant: "destructive",
      });
    },
  });
  

  const deletecollectionMutation = useMutation({
    mutationFn: deleteCollection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['user']});
      toast({
        title: "Success",
        description: "collection deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description:  error.message || "Failed to delete collection",
        variant: "destructive",
      });
    },
  });

  // Fixed handleEdit function
  const handleEdit = async (collectionId: string,  name: string, description: string, pinned:boolean) => {
   
    await updatecollectionMutation.mutateAsync({
      collectionId,
      title: name || "", // Provide default empty string
      description: description || "", // Provide default empty string
      pinned: pinned 
    });
  };

  const handleTogglePin = async (collectionId: string, pinned: boolean) => {
    await pinCollectionMutation.mutateAsync({
      collectionId,
      pinned
    });
  };

  const handleDelete = async (collectionId: string) => {
    await deletecollectionMutation.mutateAsync({
      collectionId,
    });
  };

  
    if (isLoading) {
      return <ListLoading />;
    }

    // Empty state
    if (collections.length === 0) {
      return (
        <div className="">
          <EmptyCollection type="collection"/>
        </div>
      );
    }



    // Fix the collection card rendering in grid view
    if (viewType === 'grid') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5  gap-x-10 gap-y-16  place-items-center lg:place-items-start ">
          {collections.map((collection) => (
            <div className="w-full max-w-[500px] md:max-w-[300px]" key={collection.id} 
              style={{ cursor: 'pointer' }}
            >
              <CollectionCard
                collection = {collection}
                className="h-full"
                handleEdit={handleEdit}
                handleTogglePin={handleTogglePin}
                handleDelete={handleDelete}
                isEditLoading={updatecollectionMutation?.isPending || false}
                isDeleteLoading={deletecollectionMutation?.isPending || false}
                isPinLoading={pinCollectionMutation.isPending}
              />
            </div>
          ))}
        </div>
      );
    } else {
      // Return the enhanced list view component
      return (
        <CollectionItem
          collections={collections}
          handleEdit={handleEdit}
          handleTogglePin={handleTogglePin}
          handleDelete={handleDelete}
          isEditLoading={updatecollectionMutation?.isPending || false}
          isDeleteLoading={deletecollectionMutation?.isPending || false}
          isPinLoading={pinCollectionMutation.isPending}
        />
      );
    }
}