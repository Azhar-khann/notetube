'use client'

import React, { useEffect, useState } from 'react';
import { X, PlayCircle, Clock, Loader2 } from 'lucide-react';
import { useAuth } from '@clerk/nextjs';
import StyledMarkdown from '@/app/collection/[collectionId]/video/[videoId]/components/StyledMarkdown';
import { fetchSubtopicDetails } from '../apiCalls';
import { Subtopic } from '../types';

interface SubtopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtopic: Subtopic | null;
  mainTopicColor: string;
  videoId: string;
}

export default function SubtopicModal({ 
  isOpen, 
  onClose, 
  subtopic, 
  mainTopicColor,
  videoId
}: SubtopicModalProps) {
  const { getToken } = useAuth();
  const [details, setDetails] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !subtopic) {
      setDetails(null);
      setError(null);
      return;
    }

    // Fetch details from API using subtopic ID
    const loadDetails = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const token = await getToken();
        if (!token) throw new Error('No authentication token');
        
        const response = await fetchSubtopicDetails(
          token,
          videoId,
          subtopic.id
        );
        
        setDetails(response.details);
      } catch (err) {
        console.error('Error fetching subtopic details:', err);
        setError(err instanceof Error ? err.message : 'Failed to load details');
      } finally {
        setIsLoading(false);
      }
    };

    loadDetails();
  }, [isOpen, subtopic, videoId, getToken]);

  if (!isOpen || !subtopic) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Modal */}
      <div 
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl"
        style={{ backgroundColor: '#f9f5ed' }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="sticky top-4 float-right mr-4 p-1.5 rounded-full bg-[#eeebe8] hover:bg-[#e8e4e1] text-gray-400 hover:text-gray-600 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="p-8 pt-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-1 h-8 rounded-full"
                style={{ background: mainTopicColor }}
              />
              <h2 className="text-[1.7rem] font-medium text-gray-600/90 font-serif">
                {subtopic.title}
              </h2>
            </div>

            {/* Metadata */}
            <div className="flex items-center gap-4 text-sm text-[#915a43] ml-4">
              <span className="inline-flex items-center gap-1.5">
                <PlayCircle className="w-4 h-4" />
                {subtopic.timestamp}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                {subtopic.duration}
              </span>
            </div>
          </div>

          {/* Divider */}
          <div className="w-16 h-0.5 bg-gray-300 mb-6 ml-4" />

          {/* Detailed Content */}
          <div className="ml-4">
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-gray-400 animate-spin mb-3" />
                <p className="text-gray-500 text-sm">
                  Generating detailed explanation...
                </p>
                <p className="text-gray-400 text-xs mt-1">This may take a few seconds</p>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-600 text-sm">
                  Failed to load details: {error}
                </p>
              </div>
            )}

            {!isLoading && !error && details && (
              <StyledMarkdown 
                content={details}
                className="[&>h2]:text-gray-600 [&>h3]:text-gray-600 [&>h2]:font-serif [&>h3]:font-serif"
              />
            )}

            {!isLoading && !error && !details && (
              <p className="text-gray-500 italic">No detailed content available for this subtopic.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}