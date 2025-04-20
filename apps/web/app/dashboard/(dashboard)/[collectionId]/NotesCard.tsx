'use client'
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveNotes } from '@/lib/apicalls';
import { Button } from '@/app/external/components/button';
import { Textarea } from '@/app/external/components/textarea';
import { useToast } from '@/app/external/hooks/use-toast';
import { BookText, Edit, Loader2, Save } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/app/external/components/dialog';

interface NotesCardProps {
  collectionId: string;
  notes: string;
}

export default function NotesCard({ collectionId, notes: initialNotes = '' }: NotesCardProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const hasNotes = notes && notes.trim().length > 0;

  // Save notes mutation
  const saveNotesMutation = useMutation({
    mutationFn: saveNotes,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collection'] });
      toast({
        title: "Notes saved",
        description: "Your collection notes have been saved.",
      });
      setIsDialogOpen(false); // Close the dialog after saving
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save notes",
        variant: "destructive"
      });
    }
  });

  const handleSave = () => {
    saveNotesMutation.mutate({
      collectionId,
      notes
    });
  };

  const handleOpenDialog = () => {
    setNotes(initialNotes);
    setIsDialogOpen(true);
  };

  return (
    <>
      {/* Notes Card */}
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-5 border border-green-100 flex flex-col h-full">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-full">
              <BookText className="h-4 w-4 text-green-600" />
            </div>
            <h3 className="text-sm font-medium">Collection Notes</h3>
          </div>
          
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleOpenDialog}
            className="h-8 w-8 p-0 hover:text-green-700 hover:bg-green-100"
          >
            <Edit className="h-4 w-4" />
            <span className="sr-only">Edit notes</span>
          </Button>
        </div>
        
        <div className="flex-1 min-h-[100px]">
          {hasNotes ? (
            <div className="text-sm text-gray-700 overflow-hidden">
              <div className="bg-white bg-opacity-70 rounded-md p-3 border-l-2 border-green-400 relative shadow-sm">
                {/* Note paper lines */}
                <div className="absolute inset-0 overflow-hidden ">
                    <div className="w-full h-[1px] bg-gray-100 absolute top-8" />
                    <div className="w-full h-[1px] bg-gray-100 absolute top-14" />
                    <div className="w-full h-[1px] bg-gray-100 absolute top-20" />
                </div>
                
                {/* Note content */}
                <div className="relative">
                    <p className="line-clamp-4 whitespace-pre-line font-[system-ui] text-gray-700 leading-relaxed">
                        {notes.length > 160 
                        ? `${notes.substring(0, 160)}...` 
                        : notes}
                    </p>
                    
                    {/* Fade out effect at bottom */}
                    {notes.length >= 130 && (
                        <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white to-transparent" />
                    )}
                </div>
                
                {/* Paper clip decoration */}
                <div className="absolute -top-2 -right-2 transform rotate-12">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21.44 11.05L12.25 20.24C11.1242 21.3658 9.59723 21.9983 8.005 21.9983C6.41277 21.9983 4.88584 21.3658 3.76 20.24C2.63416 19.1142 2.00166 17.5872 2.00166 15.995C2.00166 14.4028 2.63416 12.8758 3.76 11.75L12.33 3.17999C13.0806 2.42938 14.0991 2.00095 15.16 2.00095C16.2209 2.00095 17.2394 2.42938 17.99 3.17999C18.7406 3.93059 19.1691 4.94913 19.1691 6.00999C19.1691 7.07086 18.7406 8.0894 17.99 8.83999L9.41 17.41C9.0347 17.7853 8.52548 17.9945 8 17.9945C7.47452 17.9945 6.9653 17.7853 6.59 17.41C6.21469 17.0347 6.00548 16.5255 6.00548 16C6.00548 15.4745 6.21469 14.9653 6.59 14.59L15.13 6.11999" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                </div>

              </div>
              
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-center text-sm text-gray-600 ">
              <p>No notes yet. Click the edit button to add some.</p>
            </div>
          )}
        </div>
        
        {hasNotes && (
          <Button
            variant="outline" 
            size="sm"
            onClick={handleOpenDialog}
            className="mt-3 w-full border-green-200 hover:bg-green-50 text-green-700"
          >
            View All
            
          </Button>
        )} 
      </div>

      {/* Notes Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Collection Notes</DialogTitle>
            <DialogDescription>
              Add or edit notes for this collection.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 min-h-0 overflow-auto mt-4">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write your notes here..."
              className="min-h-[250px] resize-none focus-visible:ring-green-500"
            />
          </div>
          
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              disabled={saveNotesMutation.isPending}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {saveNotesMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Notes
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}