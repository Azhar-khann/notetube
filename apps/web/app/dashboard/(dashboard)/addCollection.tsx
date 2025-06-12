"use client"
import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/app/external/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/app/external/components/dialog"

import { Input } from "@/app/external/components/input"
import { Label } from "@/app/external/components/label"
import {IconPlus} from "@tabler/icons-react";
import { createCollection } from "@/lib/apicalls"
import { useState } from "react"
import { useToast } from "@/app/external/hooks/use-toast";
import { ReloadIcon } from "@radix-ui/react-icons"
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'

export function AddCollection() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open}>
      <DialogTrigger asChild>
          <Button onClick={() => setOpen(true)} className="group relative flex items-center justify-center gap-2 sm:px-3  py-2 px-1 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <IconPlus className="h-4 w-4 text-white transition-transform group-hover:rotate-90 duration-300" />
            <span className="font-sm text-sm md:text-base text-white">Add collection</span>
          </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
      <DialogPrimitive.Close onClick={() => setOpen(false)}  className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-slate-100 data-[state=open]:text-slate-500 dark:ring-offset-slate-950 dark:focus:ring-slate-300 dark:data-[state=open]:bg-slate-800 dark:data-[state=open]:text-slate-400">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
        <DialogHeader>
          <DialogTitle>Add collection</DialogTitle>
          <DialogDescription>
            Create a new collection by entering the name and description below. Click &quot;Create&quot; when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <FileForm setOpen= {setOpen}/>
      </DialogContent>
    </Dialog>
  )
}

interface Errors {
  name?: string
}

function FileForm({setOpen}: {setOpen: (isOpen: boolean) => void}, className: React.ComponentProps<"form">) {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const router = useRouter();
    
    const [title, setTitle] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [errors, setErrors] = React.useState<Errors>({});
  
    const createcollectionMutation = useMutation({
      mutationFn: createCollection,
      onSuccess: (newCollection) => {
        queryClient.invalidateQueries({ queryKey: ['collections'] });
        queryClient.invalidateQueries({ queryKey: ['user']});
        toast({
          title: "Success",
          description: "Collection created successfully",
        });
        setOpen(false);
        resetForm();
        
        // Redirect to the new collection
        router.push(`/dashboard/${newCollection.id}`);
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || 'Failed to create collection',
          variant: "destructive",
        });
      },
    });
  
    const validateInputs = () => {
      const errors: Errors = {};
      if (!title.trim()) {
        errors.name = "Collection name is required.";
      }
      setErrors(errors);
      return Object.keys(errors).length === 0;
    };
  
    const resetForm = () => {
      setTitle('');
      setDescription('');
      setErrors({});
    };
  
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (validateInputs()) {
        await createcollectionMutation.mutateAsync({
          title,
          description,
        });
      }
    };

  return (
    <form className={cn("grid items-start gap-4", className)} onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="collectionName">Collection Name</Label>
        <Input type="text" id="collectionName" placeholder="Enter collection name" onChange={(e) => setTitle(e.target.value)}/>
        {errors.name && <p className="text-red-500 text-sm">{errors.name}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="collectionDesc">Collection Description (Optional)</Label>
        <Input id="collectionDesc" placeholder="Enter collection description" onChange={(e) => setDescription(e.target.value)}/>
      </div>
      {createcollectionMutation.isPending ?
          <Button disabled variant={"outline"} className="w-48 mx-auto my-3">
          <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
              Please wait
          </Button>
          :
          <Button type="submit"  variant={"outline"} className="hover:bg-gray-100 transition-all duration-300 ease-in-out w-3/6 mx-auto">Create</Button>
      }
    </form>
  )
}