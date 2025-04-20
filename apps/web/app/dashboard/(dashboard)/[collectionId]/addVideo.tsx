"use client"

import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/app/external/components/button"
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger} from "@/app/external/components/dialog"
import { Input } from "@/app/external/components/input"
import { Label } from "@/app/external/components/label"
import {IconPlus} from "@tabler/icons-react";
import { createVideo } from "@/lib/apicalls"
import { useState } from "react"
import { useToast } from "@/app/external/hooks/use-toast";
import { ReloadIcon } from "@radix-ui/react-icons"
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams } from "next/navigation"
import { IconBrandYoutube } from "@tabler/icons-react"
import { useRouter } from "next/navigation";

export function AddVideo() {
    const [open, setOpen] = useState(false)
  
    return (
      <Dialog open={open}>
        <DialogTrigger asChild>
          <Button onClick={() => setOpen(true)} className="group relative flex items-center justify-center gap-1 sm:py-3  py-2 px-2 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <IconPlus className="h-4 w-4 text-white transition-transform group-hover:rotate-90 duration-300" />
            <span className="font-sm text-sm md:text-base text-white">Add Video</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
            <DialogPrimitive.Close onClick={() => setOpen(false)}  className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-slate-100 data-[state=open]:text-slate-500 dark:ring-offset-slate-950 dark:focus:ring-slate-300 dark:data-[state=open]:bg-slate-800 dark:data-[state=open]:text-slate-400">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          <DialogHeader>
            <DialogTitle>Add Video</DialogTitle>
            <DialogDescription>
            Create a new video by entering the name, description, and YouTube link below. Click &quot;Create&quot; when you&apos;re done.
            </DialogDescription>
          </DialogHeader>
          <VideoForm  />
        </DialogContent>
      </Dialog>
    )
}

interface Errors {
  videoName?: string
  youtubeLink?: string
  description?: string
}

function VideoForm( className: React.ComponentProps<"form">) {
    const { toast } = useToast()
    const queryClient = useQueryClient()
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [youtubeUrl, setYoutubeUrl] = useState('')
    const [errors, setErrors] = useState<Errors>({})
    const {collectionId} = useParams()
    const router = useRouter();

    // Step 1: Add videoId state
    let youtubeVideoId = ''

    const createVideoMutation = useMutation({
        mutationFn: createVideo,
        onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['videos'] })
        toast({
            title: "Success",
            description: "Video created successfully",
        })
     
        router.push(`/dashboard/${collectionId}/video/${data.id}`)

        },
        onError: (error: Error) => {
            toast({
                title: "Error",
                description: error.message || "Failed to create video",
                variant: "destructive",
            });
        },
    })

    // Step 2: Define extractYoutubeId function
    function extractYoutubeId(url: string): string {
        const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
        const match = url.match(regex);
        if (!match) throw new Error('Invalid YouTube URL');
        return match[1];
    }

    const validateInputs = () => {
        const errors: Errors = {}

        if (!title.trim()) {
        errors.videoName = "Video name is required."
        }

        if (!youtubeUrl.trim()) {
        errors.youtubeLink = "YouTube video link is required."
        } else {
            try {
                youtubeVideoId = extractYoutubeId(youtubeUrl.trim());
            } catch {
                errors.youtubeLink = "Please enter a valid YouTube URL."
            }
        }

        setErrors(errors)
        return Object.keys(errors).length === 0
    }

    

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (validateInputs()) {
            console.log('youtubeVideoId:', youtubeVideoId)
            createVideoMutation.mutate({ collectionId: collectionId as string, title, description, youtubeVideoId })
        }
    }

    return (
        <form className={cn("grid items-start gap-4", className)} onSubmit={handleSubmit}>
            <div className="grid gap-2">
                <Label htmlFor="videoName">Video Name</Label>
                <Input type="text" id="videoName" placeholder="Enter video name" onChange={(e) => setTitle(e.target.value)} value={title} />
                {errors.videoName && <p className="text-red-500 text-sm">{errors.videoName}</p>}
            </div>
            <div className="grid gap-2">
                <Label htmlFor="videoDesc">Video Description (Optional)</Label>
                <Input id="videoDesc" placeholder="Enter video description" onChange={(e) => setDescription(e.target.value)} value={description} />
                {errors.description && <p className="text-red-500 text-sm">{errors.description}</p>}
            </div>

            <div className="grid gap-2">
                <Label htmlFor="youtubeLink" className="flex items-center gap-2">
                    <IconBrandYoutube className="h-5 w-5 text-red-600" />
                    YouTube Video Link
                </Label>
                <Input 
                    id="youtubeLink" 
                    placeholder="Paste YouTube video URL here" 
                    onChange={(e) => setYoutubeUrl(e.target.value)} 
                    
                    type="url"
                    className="bg-red-50 border-red-100 h-12 focus-visible:ring-red-200 focus-visible:border-red-300"
                />
                {errors.youtubeLink && <p className="text-red-500 text-sm">{errors.youtubeLink}</p>}
            </div>

            {createVideoMutation.isPending?
                <Button disabled variant={"outline"} className="w-48 mx-auto my-3">
                <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                Please wait
                </Button>
                :
                <Button type="submit" variant={"outline"} className="hover:bg-gray-100 transition-all duration-300 ease-in-out w-3/6 mx-auto">Create</Button>
            }
        </form>
    )
}