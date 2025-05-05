"use client"

import { useState } from "react";
import Link from 'next/link';
import { IconFolderFilled, IconTrash, IconDots } from "@tabler/icons-react";
import { ReloadIcon } from "@radix-ui/react-icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/external/components/popover";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
         AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, 
         AlertDialogTitle, AlertDialogTrigger } from '@/app/external/components/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/app/external/components/dialog";
import { Button } from "@/app/external/components/button";
import { Input } from "@/app/external/components/input";
import { Label } from "@/app/external/components/label";
import { Textarea } from "@/app/external/components/textarea";
import { collection } from "@/lib/apicalls";


interface collectionListViewProps {
  collections: collection[];
  handleEdit: (collectionId: string, name: string, description: string, pinned: boolean) => Promise<void>; // Updated signature
  handleTogglePin: (collectionId: string, pinned: boolean) => Promise<void>;
  handleDelete: (collectionId: string) => Promise<void>;
  isEditLoading?: boolean;
  isDeleteLoading?: boolean;
  isPinLoading?: boolean;
}

export function CollectionItem({
  collections,
  handleEdit,
  handleTogglePin,
  handleDelete,
  isEditLoading = false,
  isDeleteLoading = false,
  isPinLoading = false 
}: collectionListViewProps) {
  // Store open states for each collection
  const [editStates, setEditStates] = useState<Record<string, boolean>>({});
  const [deleteStates, setDeleteStates] = useState<Record<string, boolean>>({});
  const [descriptionStates, setDescriptionStates] = useState<Record<string, boolean>>({});
  
  // Form state for each collection
  const [formValues, setFormValues] = useState<Record<string, { name: string, desc: string }>>({});
  
  // Helper to get form values for a collection, initializing if needed
  const getFormValues = (collection: collection) => {
    if (!formValues[collection.id]) {
      setFormValues(prev => ({
        ...prev,
        [collection.id]: { name: collection.title, desc: collection.description }
      }));
    }
    return formValues[collection.id] || { name: collection.title, desc: collection.description };
  };


  
  
  return (
    <div className="flex flex-col gap-4">
      {collections.map((collection) => {
        const { name, desc } = getFormValues(collection);
        const showSeeMore = collection.description.length > 100;
        const truncatedDesc = collection.description.length > 100 
          ? `${collection.description.slice(0, 95)}` 
          : collection.description;
        const truncatedTitle = collection.title.length > 60 
          ? `${collection.title.slice(0, 50)}...${collection.title.slice(-5)}` 
          : collection.title;
          
        return (
          <div 
            className="w-full" 
            key={collection.id}
          >
            <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 flex items-center gap-4 hover:shadow-md transition-shadow duration-200">
              <div 
                className="p-2 bg-blue-50 rounded-lg "
              >
                <IconFolderFilled className="h-5 w-5 text-blue-400" />
              </div>
              
              <div 
                className="flex-1" 
              >
                <h3 className="font-medium cursor-pointer">
                  <Link href={`/dashboard/${collection.id}`} className="inline-block transition-all duration-200 ease-in-out hover:text-gray-500 hover:translate-x-1" >
                    {truncatedTitle} 
                  </Link>
                </h3>
                {collection.description && (
                  <p className="text-sm text-gray-500 mt-1">
                    {truncatedDesc}
                    {showSeeMore && (
                      <Dialog
                        open={descriptionStates[collection.id]}
                        onOpenChange={(open) => setDescriptionStates(prev => ({ ...prev, [collection.id]: open }))}
                      >
                        <DialogTrigger asChild>
                          <button 
                            className="text-gray-400 hover:text-gray-800 font-medium cursor-pointer text-sm ml-1 collection-action"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDescriptionStates(prev => ({ ...prev, [collection.id]: true }));
                            }}
                          >
                            ...more
                          </button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                          <DialogHeader>
                            <DialogTitle className="text-xl font-semibold mb-4">{collection.title}</DialogTitle>
                          </DialogHeader>
                          <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                            {collection.description}
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}
                  </p>
                )}
              </div>
              
              <div className="text-xs text-gray-400 mr-4">
                {new Date(collection.created_at).toLocaleDateString()}
              </div>
              
              <div className="flex gap-2">
                {/* Add Pin button here, before the Edit button */}
                <button 
                  className={`p-2 hover:bg-amber-50 rounded collection-action ${collection.pinned ? 'bg-amber-50' : ''}`}
                  onClick={async (e) => {
                    e.stopPropagation();
                    await handleTogglePin(collection.id, !collection.pinned);
                  }}
                  title={collection.pinned ? "Unpin collection" : "Pin collection"}
                >
                  {isPinLoading ? (
                    <ReloadIcon className="h-4 w-4 animate-spin text-amber-500" />
                    ) : (
                    <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className='h-4 w-4 text-amber-500'
                        fill={collection.pinned ? "currentColor" : "none"}
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    )}
                </button>

                {/* Edit Popover */}
                <Popover 
                  open={editStates[collection.id]} 
                  onOpenChange={(open) => setEditStates(prev => ({ ...prev, [collection.id]: open }))}
                >
                  <PopoverTrigger asChild>
                    <button 
                      className="p-2 hover:bg-gray-100 rounded collection-action"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditStates(prev => ({ ...prev, [collection.id]: true }));
                      }}
                    >
                      <IconDots className="h-5 w-5 text-gray-700" />
                    </button>
                  </PopoverTrigger>
                  
                  <PopoverContent className="w-80">
                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <h4 className="font-medium leading-none">Edit</h4>
                        <p className="text-[13px] text-muted-foreground">
                          Edit Title and description.
                        </p>
                      </div>
                      
                      <div className="grid gap-2">
                        <div className="grid grid-cols-3 items-center gap-4">
                          <Label htmlFor={`title-${collection.id}`} className="text-[13px]">Title</Label>
                          <Input
                            id={`title-${collection.id}`}
                            value={name}
                            className="col-span-2 h-8"
                            onChange={(e) => setFormValues(prev => ({
                              ...prev,
                              [collection.id]: { ...prev[collection.id], name: e.target.value }
                            }))}
                          />
                        </div>
                        
                        <div className="grid grid-cols-3 items-center gap-4">
                          <Label htmlFor={`desc-${collection.id}`} className="text-[13px]">Description</Label>
                          <Textarea
                            id={`desc-${collection.id}`}
                            value={desc}
                            className="col-span-2 h-8"
                            onChange={(e) => setFormValues(prev => ({
                              ...prev,
                              [collection.id]: { ...prev[collection.id], desc: e.target.value }
                            }))}
                          />
                        </div>
                        
                        {isEditLoading ?
                          <Button disabled variant={"outline"} className="w-48 mx-auto my-3">
                            <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                            Please wait
                          </Button>
                          :
                          <Button 
                            variant={"outline"} 
                            className="w-48 mx-auto my-3 hover:bg-gray-100 transition-all duration-300 ease-in-out" 
                            onClick={async () => {
                              await handleEdit(collection.id, name, desc, collection.pinned);
                              setEditStates(prev => ({ ...prev, [collection.id]: false }));
                            }}
                          >
                            Done
                          </Button>
                        }
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
                
                {/* Delete Dialog */}
                <AlertDialog 
                  open={deleteStates[collection.id]}
                  onOpenChange={(open) => setDeleteStates(prev => ({ ...prev, [collection.id]: open }))}
                >
                  <AlertDialogTrigger asChild>
                    <button 
                      className="p-2 hover:bg-gray-100 rounded collection-action"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteStates(prev => ({ ...prev, [collection.id]: true }));
                      }}
                    >
                      <IconTrash className="h-4 w-4 text-red-500" />
                    </button>
                  </AlertDialogTrigger>
                  
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure you want to delete this collection?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your
                        collection and remove data from our servers.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    
                    <AlertDialogFooter>
                      <AlertDialogCancel onClick={() => setDeleteStates(prev => ({ ...prev, [collection.id]: false }))}>
                        Cancel
                      </AlertDialogCancel>
                      {isDeleteLoading ? 
                        <Button disabled className=" ">
                          <ReloadIcon className=" mr-2 h-3 w-3 animate-spin" />
                          Please wait
                        </Button>
                        :
                        <AlertDialogAction 
                          onClick={async () => {
                            await handleDelete(collection.id);
                            setDeleteStates(prev => ({ ...prev, [collection.id]: false }));
                          }}
                        >
                          Delete
                        </AlertDialogAction>
                      }
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}