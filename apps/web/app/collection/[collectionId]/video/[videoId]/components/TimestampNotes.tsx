'use client'
import { IconNote, IconClock, IconTrash, IconEdit } from '@tabler/icons-react';
import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { fetchTimestampNotes, createTimestampNote, updateTimestampNote, deleteTimestampNote } from '../apiCalls';
import { TimestampNote } from '../types';
import { useToast } from '@/app/external/hooks/use-toast';
import { formatTimestamp } from '../LessonContent';
import { formatDate, truncateText } from '@/lib/utils';
import GeneralModal from '@/app/components/GeneralModal';

interface TimestampNotesProps {
  videoId: string;
  showAddNote: boolean;
  onToggleAddNote: (show: boolean) => void;
  onSeekTo: (seconds: number) => void;
  currentVideoTime: number;
}

export default function TimestampNotes({ videoId, showAddNote, onToggleAddNote, onSeekTo, currentVideoTime }: TimestampNotesProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const [newNote, setNewNote] = useState('');
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [selectedNote, setSelectedNote] = useState<TimestampNote | null>(null);

  // Fetch timestamp notes
  const { data: timestampNotes = [], isLoading } = useQuery<TimestampNote[]>({
    queryKey: ['timestampNotes', videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchTimestampNotes(token, videoId);
    },
  });

  // Create timestamp note mutation
  const createNoteMutation = useMutation({
    mutationFn: async (data: { videoId: string; timestamp: number; note: string }) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return createTimestampNote(token, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timestampNotes', videoId] });
      toast({
        title: "Success",
        description: "Note added successfully.",
      });
      setNewNote('');
      onToggleAddNote(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add note.",
        variant: "destructive",
      });
    }
  });

  // Update timestamp note mutation
  const updateNoteMutation = useMutation({
    mutationFn: async ({ noteId, data }: { noteId: string; data: { note: string } }) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return updateTimestampNote(token, noteId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timestampNotes', videoId] });
      toast({
        title: "Success",
        description: "Note updated successfully.",
      });
      setEditingNote(null);
      setEditNoteText('');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update note.",
        variant: "destructive",
      });
    }
  });

  // Delete timestamp note mutation
  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return deleteTimestampNote(token, noteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timestampNotes', videoId] });
      toast({
        title: "Success",
        description: "Note deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete note.",
        variant: "destructive",
      });
    }
  });

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    
    createNoteMutation.mutate({
      videoId,
      timestamp: currentVideoTime,
      note: newNote.trim(),
    });
  };

  const handleDeleteNote = (noteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNoteMutation.mutate(noteId);
  };

  const handleEditNote = (note: TimestampNote, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingNote(note.id);
    setEditNoteText(note.note);
  };

  const handleSaveEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editNoteText.trim() || !editingNote) return;
    
    updateNoteMutation.mutate({
      noteId: editingNote,
      data: { note: editNoteText.trim() }
    });
  };

  const handleCancelEdit = () => {
    setEditingNote(null);
    setEditNoteText('');
  };

  const handleCancel = () => {
    onToggleAddNote(false);
    setNewNote('');
  };

  const handleSeeMore = (note: TimestampNote, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedNote(note);
  };

  // Helper function to check if note is long (more than 90 characters)
  const isNoteLong = (note: string) => {
    return note.length > 90;
  };

  if (isLoading) return null;

  return (
    <div>
      {/* Add Note Form */}
      {showAddNote && (
        <div className="mb-6 p-4 bg-transparent rounded-2xl">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Note</label>
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Write your note about what you're currently watching..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none min-h-[80px] resize-none"
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <Lightbulb className="w-4 h-4 text-gray-500" strokeWidth={1.5} />
                Timestamp: {formatTimestamp(currentVideoTime)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleAddNote}
                disabled={!newNote.trim() || createNoteMutation.isPending}
                className={`px-4 py-2 text-gray-600 text-sm font-medium rounded-full transition-colors ${
                  newNote.trim() && !createNoteMutation.isPending
                    ? 'button-color hover:bg-orange-600 text-white' 
                    : 'bg-gray-200 cursor-not-allowed'
                }`}
              >
                {createNoteMutation.isPending ? 'Saving...' : 'Save Note'}
              </button>
              <button
                onClick={handleCancel}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add the animation CSS */}
      <style jsx>{`
        @keyframes fadeInUp {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(.98);
          }
          60% {
            opacity: 1;
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      {/* Notes List - No sorting */}
      {timestampNotes.length === 0 ? (
        <div className="text-center py-12">
          <IconNote className="w-12 h-12 text-gray-300 mx-auto mb-4" strokeWidth={1.5}/>
          <p className="text-gray-600 mb-3">No notes yet. Start taking notes while watching!</p>
          {!showAddNote && (
            <button
              onClick={() => onToggleAddNote(true)}
              className="px-4 py-2 bg-stone-200/75 hover:bg-stone-300/75 text-gray-700 text-sm font-normal rounded-3xl transition-colors"
            >
              Add Your First Note
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {timestampNotes.map((note, index) => (
            <div
              key={note.id}
              className="group relative"
              style={{
                animation: `fadeInUp 0.55s ease-out ${index * 0.08}s both`
              }}
            >
              {editingNote === note.id ? (
                <div className="w-full bg-[#f5f3f1] rounded-3xl p-4 border border-gray-100">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-stone-50 text-gray-600 text-xs font-semibold rounded-full">
                        {formatTimestamp(note.timestamp)}
                      </span>
                      <IconClock className="w-3 h-3 text-gray-600" />
                    </div>
                    <textarea
                      value={editNoteText}
                      onChange={(e) => setEditNoteText(e.target.value)}
                      className="w-full px-3 py-2 bg-transparent text-sm border-b border-orange-500 focus:outline-none min-h-[60px] resize-none"
                      autoFocus
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleSaveEdit}
                        disabled={updateNoteMutation.isPending}
                        className="px-3 py-1 button-color hover:bg-orange-600 text-white text-xs font-medium rounded-full transition-colors disabled:opacity-50"
                      >
                        {updateNoteMutation.isPending ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="px-3 py-1 bg-gray-300 text-white hover:bg-gray-400 text-xs font-medium rounded-full transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => onSeekTo(note.timestamp)}
                  className="w-full text-left bg-[#f5f3f1] rounded-3xl p-4 border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all hover:bg-[#eae8e3]"
                >
                  <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 bg-stone-50 text-gray-600 text-xs font-semibold rounded-full">
                          {formatTimestamp(note.timestamp)}
                        </span>
                        <IconClock className="w-3 h-3 text-gray-600" />
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button
                          onClick={(e) => handleEditNote(note, e)}
                          className="p-1 text-gray-400 hover:text-orange-500 transition-all"
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteNote(note.id, e)}
                          disabled={deleteNoteMutation.isPending}
                          className="p-1 text-gray-400 hover:text-orange-600 transition-all disabled:opacity-50"
                        >
                          <IconTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-700 leading-relaxed flex-1 mb-2">
                      {truncateText(note.note, 90)}
                    </p>
                    
                    {isNoteLong(note.note) && (
                      <button
                        onClick={(e) => handleSeeMore(note, e)}
                        className="text-xs text-orange-500 hover:text-orange-600 font-medium mb-2 text-left"
                      >
                        see more
                      </button>
                    )}
                    
                    <p className="text-xs text-gray-400 mt-auto">
                      {formatDate(note.createdAt)}
                    </p>
                  </div>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* General Modal for full note */}
      <GeneralModal
        isOpen={selectedNote !== null}
        onClose={() => setSelectedNote(null)}
        title={`Note at ${selectedNote ? formatTimestamp(selectedNote.timestamp) : ''}`}
        description={selectedNote?.note || ''}
      />
    </div>
  );
}