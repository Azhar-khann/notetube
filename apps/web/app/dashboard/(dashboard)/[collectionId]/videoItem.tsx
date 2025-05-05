'use client'

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { IconTrash, IconDots, IconPinFilled, IconPin } from "@tabler/icons-react";
import { Video } from '@/lib/apicalls';
import { Popover, PopoverContent, PopoverTrigger } from "@/app/external/components/popover";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, 
    AlertDialogTitle, AlertDialogTrigger } from '@/app/external/components/alert-dialog';
import { Button } from "@/app/external/components/button";
import { Input } from "@/app/external/components/input";
import { Label } from "@/app/external/components/label";
import { Textarea } from "@/app/external/components/textarea";
import { ReloadIcon } from "@radix-ui/react-icons";
import { CirclePlay } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/app/external/components/dialog";

interface VideoItemProps {
  video: Video;
  collectionId: string;
  handleEdit: (collectionId: string, videoId: string, title: string, description: string, pinned:boolean) => Promise<void>;
  handleTogglePin: (collectionId: string, videoId: string, pinned: boolean) => Promise<void>;
  handleDelete: (collectionId: string, videoId: string) => Promise<void>;
  isEditLoading?: boolean;
  isDeleteLoading?: boolean;
  isPinLoading?: boolean;
}

export function VideoItem({
  video,
  collectionId,
  handleEdit,
  handleDelete,
  handleTogglePin,
  isEditLoading = false,
  isDeleteLoading = false,
  isPinLoading = false
}: VideoItemProps) {
  const router = useRouter();
  
  // Track open state for this video
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  
  // Form state for this video
  const [formValues, setFormValues] = useState({
    title: video.title,
    desc: video.description || ''
  });
  
  

  const truncatedTitle = video.title.length > 40 
    ? `${video.title.slice(0, 30)}...${video.title.slice(-5)}` 
    : video.title;
    
  // Check if description is too long and needs truncation
  const showSeeMore = video.description && video.description.length > 80;
  const truncatedDesc = showSeeMore
    ? `${video.description.slice(0, 75)}`
    : video.description;
        
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center gap-4">
        
        <div 
          className="relative min-w-[64px] h-16 bg-gray-50 rounded-md overflow-hidden cursor-pointer text-align-center flex items-center justify-center"
          onClick={() => router.push(`/dashboard/${collectionId}/video/${video.id}`)}
        >
          <CirclePlay color='red' width={26} height={26} />
        </div>
        
        
        <div className="flex-1 min-w-0">
          
          <h3 className="font-medium">
            <Link 
              href={`/dashboard/${collectionId}/video/${video.id}`}
              className="inline-block transition-all duration-200 ease-in-out hover:text-gray-500 hover:translate-x-1"
            >
              {truncatedTitle}
            </Link>
          </h3>
          
          {/* Description with modal */}
          {video.description && (
            <p className="text-sm text-gray-500 mt-1">
              {truncatedDesc}
              {showSeeMore && (
                <Dialog
                  open={isDescriptionOpen}
                  onOpenChange={setIsDescriptionOpen}
                >
                  <DialogTrigger asChild>
                    <button 
                      className="text-gray-400 hover:text-gray-800 font-medium cursor-pointer text-sm ml-1 video-action"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsDescriptionOpen(true);
                      }}
                    >
                      ...more
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="text-xl font-semibold mb-4">{video.title}</DialogTitle>
                    </DialogHeader>
                    <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                      {video.description}
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </p>
          )}
        </div>
        
        
        <div className="flex gap-2">
         
          <span className="text-gray-400 text-sm flex items-center gap-1 ml-auto">
            {new Date(video.created_at).toLocaleDateString()}
          </span>
          {/* Pin button */}
          <button 
            className={`p-2 rounded-full video-action text-amber-500 ${video.pinned ? 'bg-amber-50' : 'bg-white hover:bg-amber-100'}`}
            onClick={async (e) => {
                e.stopPropagation();
                await handleTogglePin(collectionId,video.id,!video.pinned)
            }}
            title={video.pinned ? "Unpin video" : "Pin video"}
          >
            {isPinLoading ? (
            <ReloadIcon className="h-4 w-4 animate-spin" />
            ) : (
            video.pinned ? <IconPinFilled size={18} /> : <IconPin size={18} />
            )}
          </button>
          
          {/* Edit Popover */}
          <Popover 
            open={isEditOpen} 
            onOpenChange={setIsEditOpen}
          >
            <PopoverTrigger asChild>
              <button 
                className="p-2 hover:bg-gray-100 rounded-full video-action"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditOpen(true);
                }}
              >
                <IconDots size={18} className="text-gray-700" />
              </button>
            </PopoverTrigger>
            
            <PopoverContent className="w-80">
              <div className="grid gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium leading-none">Edit Video</h4>
                  <p className="text-[13px] text-muted-foreground">
                    Edit title and description.
                  </p>
                </div>
                
                <div className="grid gap-2">
                  <div className="grid grid-cols-3 items-center gap-4">
                    <Label htmlFor={`title-${video.id}`} className="text-[13px]">Title</Label>
                    <Input
                      id={`title-${video.id}`}
                      value={formValues.title}
                      className="col-span-2 h-8"
                      onChange={(e) => setFormValues(prev => ({
                        ...prev,
                        title: e.target.value
                      }))}
                    />
                  </div>
                  
                  <div className="grid grid-cols-3 items-center gap-4">
                    <Label htmlFor={`desc-${video.id}`} className="text-[13px]">Description</Label>
                    <Textarea
                      id={`desc-${video.id}`}
                      value={formValues.desc}
                      className="col-span-2"
                      onChange={(e) => setFormValues(prev => ({
                        ...prev,
                        desc: e.target.value
                      }))}
                    />
                  </div>
                  
                  {isEditLoading ?
                    <Button disabled variant="outline" className="w-48 mx-auto my-3">
                      <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                      Please wait
                    </Button>
                    :
                    <Button 
                      variant="outline" 
                      className="w-48 mx-auto my-3" 
                      onClick={async () => {
                        await handleEdit(
                          collectionId, 
                          video.id, 
                          formValues.title, 
                          formValues.desc,
                          video.pinned
                        );
                        setIsEditOpen(false);
                      }}
                    >
                      Save Changes
                    </Button>
                  }
                </div>
              </div>
            </PopoverContent>
          </Popover>
          
          {/* Delete Dialog */}
          <AlertDialog 
            open={isDeleteOpen}
            onOpenChange={setIsDeleteOpen}
          >
            <AlertDialogTrigger asChild>
              <button 
                className="p-2 hover:bg-red-50 rounded-full video-action"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDeleteOpen(true);
                }}
              >
                <IconTrash size={18} className="text-red-500" />
              </button>
            </AlertDialogTrigger>
            
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure you want to delete this video?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete your
                  video and all associated data (notes, quiz results, etc.) from our servers.
                </AlertDialogDescription>
              </AlertDialogHeader>
              
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setIsDeleteOpen(false)}>
                  Cancel
                </AlertDialogCancel>
                {isDeleteLoading ? 
                  <Button disabled className="bg-red-500">
                    <ReloadIcon className="mr-2 h-3 w-3 animate-spin" />
                    Please wait
                  </Button>
                  :
                  <AlertDialogAction 
                    onClick={async () => {
                      await handleDelete(collectionId, video.id);
                      setIsDeleteOpen(false);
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
}