"use client"

import { IconTrash, IconDots } from "@tabler/icons-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/external/components/popover"
import { Input } from "@/app/external/components/input";
import { Label } from "@/app/external/components/label";
import { Button } from "@/app/external/components/button";
import { useState } from "react";
import { ReloadIcon } from "@radix-ui/react-icons"
import {AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger} from '@/app/external/components/alert-dialog'
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Textarea } from "@/app/external/components/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/app/external/components/dialog"
import { Video } from "@/lib/apicalls";
import { SkeletonOne } from "@/app/external/components/cardSkeletons";
import { PlaySquare } from 'lucide-react';

interface videoCardProps {
  video: Video
  handleEdit: (collectionId: string, videoId: string, name: string, description: string, pinned:boolean) => Promise<void>;
  handleTogglePin: (collectionId: string, videoId: string, pinned: boolean) => Promise<void>;
  handleDelete: (collectionId: string, videoId: string) => Promise<void>;
  isEditLoading: boolean;
  isDeleteLoading: boolean;
  isPinLoading?: boolean; 
}

export default function VideoCard({video,handleEdit,handleDelete,isEditLoading,isDeleteLoading, handleTogglePin, isPinLoading}: videoCardProps) {
    
    const { id, title, description, created_at, pinned } = video
    const [name, setName] = useState(title);
    const [desc, setDesc] = useState(description);
    const [openEdit, setOpenEdit] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);
    const { collectionId } = useParams();
    const [openFullDesc, setOpenFullDesc] = useState(false)

    const showSeeMore = description.length > 39;
    const truncatedDesc = description.length > 39 ? `${description.slice(0, 30)}` : description;
    const truncatedTitle = title.length > 25 ? `${title.slice(0, 15)}...${title.slice(-5)}` : title;


  return (
    <div className="row-span-1 rounded-xl group/bento shadow-sm hover:shadow-xl transition duration-200 shadow-input dark:shadow-none p-4 dark:bg-black dark:border-white/[0.2] bg-white border justify-between flex flex-col space-y-4">
        <div className="flex justify-between">

            <div className="flex items-center gap-1">
                <button 
                    className={`p-1 rounded-full transition duration-300 ${pinned ? 'bg-amber-100' : 'bg-white hover:bg-amber-50'}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePin(collectionId as string, id, !pinned);
                    }}
                    title={pinned ? "Unpin collection" : "Pin collection"}
                    >
                    {isPinLoading ? (
                    <ReloadIcon className="h-4 w-4 animate-spin text-amber-500" />
                    ) : (
                        <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className='h-5 w-5 text-amber-500'
                        fill={pinned ? "currentColor" : "none"}
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                        >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                    )}
                </button>

                <span className='text-sm text-gray-400 '>{new Date(created_at).toLocaleDateString()}</span>
            </div>

            <Popover open={openEdit} onOpenChange={setOpenEdit}>
            <PopoverTrigger asChild>
                <button 
                className="hover:text-gray-500 hover:stroke-6 hover:scale-110 transition duration-300 ease-in-out" 
                onClick={() => setOpenEdit(true)}
                >
                <IconDots className="h-7 w-7 stroke-4" />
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
                    <Label htmlFor="width" className="text-[13px]">Title</Label>
                    <Input
                        id="width"
                        value={name}
                        className="col-span-2 h-8"
                        onChange={(e) => setName(e.target.value)}
                    />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-4">
                    <Label htmlFor="maxWidth" className="text-[13px]">Description</Label>
                    <Textarea
                        id="maxWidth"
                        value={desc}
                        className="col-span-2 h-8"
                        onChange={(e) => setDesc(e.target.value)}
                    />
                    </div>

                    <Button 
                    variant="outline" 
                    className="w-48 mx-auto my-3 hover:bg-gray-100 transition-all duration-300 ease-in-out"
                    onClick={async () =>  {
                        await handleEdit(collectionId as string, id, name, desc, pinned);
                        setOpenEdit(false)
                    }}
                    disabled={isEditLoading}
                    >
                    {isEditLoading ? (
                        <>
                        <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                        Please wait
                        </>
                    ) : (
                        "Done"
                    )}
                    </Button>
                </div>
                </div>
            </PopoverContent>
            </Popover>
        </div>

        <Link href={`/dashboard/${collectionId}/video/${id}`}><SkeletonOne /></Link>
      
        <div className="group-hover/bento:translate-x-2 transition duration-200">
            <PlaySquare className="h-4 w-4 text-neutral-500" />

            <div className="flex justify-between">
            <div className="font-sans font-bold text-neutral-600 dark:text-neutral-200 mb-2 mt-2 hover:text-neutral-400 transition-colors duration-200">
                <Link href={`/dashboard/${collectionId}/video/${id}`}>{truncatedTitle}</Link>
            </div>

            <div>
                <AlertDialog open={openDelete}>
                <AlertDialogTrigger asChild>
                    <button 
                    className="bg-white p-1 rounded-full hover:bg-red-100 transition duration-300" 
                    onClick={() => setOpenDelete(true)}
                    >
                    <IconTrash size={20} stroke={1.5} color="red" />
                    </button>
                </AlertDialogTrigger>

                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure you want to delete this video?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your
                        video and remove data from our servers.
                    </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setOpenDelete(false)}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={async () => {
                            await handleDelete(collectionId as string, id);
                            setOpenDelete(false)
                        }}
                        disabled={isDeleteLoading}
                    >
                        {isDeleteLoading ? (
                        <>
                            <ReloadIcon className="mr-2 h-3 w-3 animate-spin" />
                            Please wait
                        </>
                        ) : (
                        "Delete"
                        )}
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
                </AlertDialog>
            </div>
            </div>

            <div className="font-sans font-normal text-neutral-600 text-xs dark:text-neutral-300">
                    <span className="text-sm">
                        {truncatedDesc}
                        {showSeeMore && (
                            <>
                                <Dialog open={openFullDesc} onOpenChange={setOpenFullDesc}>
                                    <DialogTrigger asChild>
                                        <button 
                                            className=" text-gray-400 hover:text-gray-800 font-medium cursor-pointer text-sm"
                                            onClick={() => setOpenFullDesc(true)}
                                        >
                                            ...more
                                        </button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[425px]">
                                        <DialogHeader>
                                            <DialogTitle className="text-xl font-semibold mb-4">{title}</DialogTitle>
                                        </DialogHeader>
                                        <div className="text-sm text-gray-700 whitespace-pre-wrap">
                                            {description}
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </>
                        )}
                    </span>
            </div>

        </div>
    </div>
  );
}