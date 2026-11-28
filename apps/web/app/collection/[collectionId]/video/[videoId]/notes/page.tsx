'use client'

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { Play } from 'lucide-react';
import Tiptap from './Tiptap';
import { fetchNotes } from './apiCalls';
import DraggableYouTubePlayer from './components/DraggableYouTubePlayer';

export default function NotesPage({ params }: { params: { collectionId: string; videoId: string } }) {
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const { getToken } = useAuth();

  // Fetch existing notes and video data
  const { data: notesData, isLoading } = useQuery({
    queryKey: ['notes', params.videoId],
    queryFn: async () => {
      const token = await getToken();
      return fetchNotes(params.videoId, token || '');
    },
  });

  if (isLoading) return null;

  // If no data, show error
  if (!notesData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600">Failed to load video data</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto w-[100%] mt-10">
        {/* Play Button - Centered above everything */}
        <div className="flex items-center justify-center mb-6">
          <button
            onClick={() => setIsPlayerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-600 rounded-full text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            <Play className="w-4 h-4" />
            Lesson
          </button>
        </div>

        <Tiptap 
          videoId={params.videoId}
          initialContent={notesData.note?.content}
        />
      </div>

      {/* Draggable YouTube Player - appears when button is clicked */}
      {isPlayerOpen && (
        <DraggableYouTubePlayer 
          videoId={notesData.youtubeVideoId}
          videoTitle="Lesson Video"
          onClose={() => setIsPlayerOpen(false)}
        />
      )}
    </>
  );
}