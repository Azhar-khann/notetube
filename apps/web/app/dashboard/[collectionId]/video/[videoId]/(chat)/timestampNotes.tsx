'use client'
import { useState } from "react";
import { Button } from "@/app/external/components/button";
import { Edit, Save, Trash2, ChevronDown, ChevronUp, Plus } from "lucide-react";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger,DialogFooter,DialogClose,} from "@/app/external/components/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchTimestampNotes, saveTimestampNotes, TimestampNote } from "@/lib/apicalls";
import { useToast } from "@/app/external/hooks/use-toast";
import { timeStringToSeconds } from "@/lib/utils";

interface TimestampNotesProps {
  videoId: string;
  collectionId: string;
  handleTimestampClick: (timeInSeconds: number) => void;
}

export function TimestampNotes({ videoId, collectionId, handleTimestampClick }: TimestampNotesProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // State for expanded notes
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  
  // State for new/edited note
  const [currentNote, setCurrentNote] = useState<Partial<TimestampNote>>({
    timestamp: "", // Initialize with string format
    title: "",
    content: ""
  });
  
  // State to track dialog mode (add/edit)
  const [dialogMode, setDialogMode] = useState<"add" | "edit">("add");
  
  // State to control dialog open/close
  const [dialogOpen, setDialogOpen] = useState(false);

  // Add state to track which note is being deleted
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);

  // Add new state for timestamp error
  const [timestampError, setTimestampError] = useState<string | null>(null);

  // Fetch time stamp notes from API
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['timestamp-notes'],
    queryFn: () => fetchTimestampNotes({ collectionId, videoId }),
  });

  // Single mutation to save the entire notes collection
  const saveNotesMutation = useMutation({
    mutationFn: saveTimestampNotes,
    onSuccess: (data) => {
      queryClient.setQueryData(['timestamp-notes'], data);
      setDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "An error occurred while saving your note. Please try again.",
      });
    }
  });

    //ValidateTime function that validates input
    const validateTime = (timeStr: string): string => {
        // Reset error state first
        setTimestampError(null);
        // Check for non-digit characters (except colons)
        if (/[^\d:]/.test(timeStr)) {
            setTimestampError("Timestamp can only contain digits and colons");
            return timeStr;
        }
        
        // Split by colons
        const parts = timeStr.split(':');

        // Validate based on number of parts
        if (parts.length <= 1 || parts.length > 3) {
            setTimestampError("Invalid timestamp format");
            return timeStr;
        }
        // For MM:SS or SS format
        if (parts.length === 2) {
            if ( (parts[0].length > 2 || parts[0].length < 1)  || parts[1].length != 2) {
                setTimestampError("Invalid timestamp format");
                return timeStr;
            }
        }
        // For HH:MM:SS format
        if (parts.length === 3) {
            if ( parts[0].length < 1 || (parts[1].length > 2 || parts[1].length < 1)  || parts[2].length != 2) {
                setTimestampError("Invalid timestamp format");
                return timeStr;
            }
        }
        // If all checks pass, return the original string
        return timeStr;
    };
  
  // Toggle note expansion
  const toggleNoteExpansion = (noteId: string) => {
    setExpandedNotes(prev => ({
      ...prev,
      [noteId]: !prev[noteId]
    }));
  };

  // Handle opening dialog for adding a new note
  const handleAddNote = () => {
    setDialogMode("add");
    setCurrentNote({
      timestamp: "0:00", // Use string format
      title: "",
      content: ""
    });
    setDialogOpen(true);
  };

  // Handle opening dialog for editing a note
  const handleEditNote = (note: TimestampNote) => {
    setDialogMode("edit");
    setCurrentNote({ ...note });
    setDialogOpen(true);
  };

  // Handle saving a note (add or edit)
  const handleSaveNote = () => {
        if (!currentNote.content?.trim()) return;
        let updatedNotes: TimestampNote[];
        
        if (dialogMode === "add") {
        // For adding, we send the new note to the server without an ID
        // The server will generate an ID
        const newNote = {
            timestamp: currentNote.timestamp || 0,
            title: currentNote.title?.trim() || undefined,
            content: currentNote.content.trim(),
        };
        updatedNotes = [...notes, newNote as TimestampNote];
        } else {
        updatedNotes = notes.map(note => 
            note.id === currentNote.id ? { 
                ...note, 
                timestamp: currentNote.timestamp || note.timestamp,
                title: currentNote.title?.trim() || undefined,
                content: currentNote.content?.trim() || note.content,
            } : note
        );
        }
        // Save the entire collection of notes
        saveNotesMutation.mutate({collectionId,videoId,notes: updatedNotes});
    };

  // Handle deleting a note 
  const handleDeleteNote = (noteId: string) => {
    // Set the deleting note ID to show loading state
    setDeletingNoteId(noteId);
    // Filter out the note to be deleted
    const updatedNotes = notes.filter(note => note.id !== noteId);
    // Save the entire collection without the deleted note
    saveNotesMutation.mutate( {collectionId,videoId,notes: updatedNotes},
        {
            onSuccess: (data) => {
            queryClient.setQueryData(['timestamp-notes'], data);
            setDeletingNoteId(null); // Reset loading state on success
            },
            onError: () => {
            setDeletingNoteId(null);
            toast({variant: "destructive",title: "Error",description: "Failed to delete note. Please try again."});
            }
        }
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Note input header */}
      <div className="px-4 pb-1 pt-4 bg-amber-50 border-b border-amber-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-amber-900">Personal Video Notes</h3>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
                setDialogOpen(open);
                // Reset timestamp error when dialog closes
                if (!open) {
                setTimestampError(null);
                }
            }}>
            <DialogTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                className="bg-white text-amber-700 border-amber-200 hover:bg-amber-100"
                onClick={handleAddNote}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Note
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle>{dialogMode === "add" ? "Add New Note" : "Edit Note"}</DialogTitle>
                <DialogDescription>
                  Create a timestamped note to mark an important moment in this video.
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="flex items-center gap-4">
                  <label className="text-sm font-medium w-20">Timestamp:</label>
                  <div className="flex-1 flex-col">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={currentNote.timestamp}
                        onChange={(e) => setCurrentNote(prev => ({ 
                          ...prev, 
                          timestamp: validateTime(e.target.value )
                        }))}
                        className={`w-32 px-3 py-2 border ${timestampError ? 'border-red-500' : 'border-gray-300'} rounded-md text-center font-mono text-sm`}
                      />
                      <span className="text-xs text-gray-500">Format: M:SS or MM:SS or H:MM:SS</span>
                    </div>
                    {timestampError && (
                      <div className="text-red-500 text-xs mt-1">{timestampError}</div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <label className="text-sm font-medium w-20">Title:</label>
                  <input
                    type="text"
                    value={currentNote.title || ""}
                    onChange={(e) => setCurrentNote(prev => ({ ...prev, title: e.target.value }))}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="Optional title for your note"
                  />
                </div>
                
                <div className="flex gap-4">
                  <label className="text-sm font-medium w-20 pt-2">Note:</label>
                  <textarea
                    value={currentNote.content || ""}
                    onChange={(e) => setCurrentNote(prev => ({ ...prev, content: e.target.value }))}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md min-h-[100px]"
                    placeholder="Write your note here..."
                  />
                </div>
              </div>
              
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button 
                  onClick={handleSaveNote}
                  disabled={!currentNote.content?.trim() || saveNotesMutation.isPending || timestampError !== null}
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                >
                  {saveNotesMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 mr-2 border-t-2 border-r-2 border-white rounded-full animate-spin"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-1" />
                      {dialogMode === "add" ? "Save Note" : "Update Note"}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Note list */}
      <div className="flex-1 overflow-auto p-4 bg-gradient-to-b from-amber-50/50 to-white">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-600"></div>
          </div>
        ) : notes.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-lg border border-dashed border-amber-200">
            <div className="text-amber-800 font-medium mb-1">No notes yet</div>
            <p className="text-sm text-amber-600">
              Create timestamps to mark important moments in the video
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {notes.map((note) => (
              <li key={note.id} className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow">
                <div className="flex items-start">
                  <button
                    onClick={() => handleTimestampClick(timeStringToSeconds(note.timestamp))}
                    className="bg-amber-50 hover:bg-amber-200 text-amber-700 px-2 py-1 rounded text-sm font-mono mr-3 transition-colors"
                  >
                    {note.timestamp}
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    {note.title && (
                      <h4 className="font-medium text-gray-800 mb-1">{note.title}</h4>
                    )}
                    
                    <div className="text-gray-700">
                      {expandedNotes[note.id] || note.content.length <= 120 ? (
                        <p>{note.content}</p>
                      ) : (
                        <p>{note.content.substring(0, 120)}...</p>
                      )}
                      
                      {note.content.length > 120 && (
                        <button 
                          onClick={() => toggleNoteExpansion(note.id)}
                          className="text-amber-600 hover:text-amber-800 text-sm flex items-center mt-1"
                        >
                          {expandedNotes[note.id] ? (
                            <>Show less <ChevronUp className="h-3 w-3 ml-1" /></>
                          ) : (
                            <>Show more <ChevronDown className="h-3 w-3 ml-1" /></>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col space-y-1 ml-2">
                    <button 
                      onClick={() => handleEditNote(note)}
                      className="text-green-700 hover:text-green-600 p-1.5 rounded-full hover:bg-gray-100"
                      disabled={saveNotesMutation.isPending}
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteNote(note.id)}
                      className="text-red-400 hover:text-red-500 p-1.5 rounded-full hover:bg-gray-100"
                      disabled={saveNotesMutation.isPending || deletingNoteId === note.id}
                    >
                      {deletingNoteId === note.id ? (
                        <div className="h-4 w-4 border-t-2 border-r-2 border-red-400 rounded-full animate-spin"></div>
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                
                <div className="text-xs text-gray-500 mt-2 pl-12">
                  Added {new Date(note.created_at).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default TimestampNotes;