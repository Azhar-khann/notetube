'use client'

import { useState } from 'react';
import { X, Plus, Play, CirclePlus } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import DatePicker from './DatePicker';
import ColorPicker from './ColorPicker';
import VideoSelector from './VideoSelector';
import { GoalFormData, GOAL_COLORS } from '../types';
import { fetchCategoriesWithVideos, addGoal } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';

interface AddGoalProps {
  onClose: () => void;
}

export default function AddGoal({ onClose }: AddGoalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('');
  const [targetDate, setTargetDate] = useState<Date | undefined>(undefined);
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [isVideoSelectorOpen, setIsVideoSelectorOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();

  // Fetch categories with videos
  const { data: categories = [] } = useQuery({
    queryKey: ['categories-with-videos'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchCategoriesWithVideos(token);
    },
    staleTime: 1000 * 60 * 10,
  });

  // Add goal mutation
  const addGoalMutation = useMutation({
    mutationFn: async (data: GoalFormData) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return addGoal(token, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: 'Goal created',
        description: 'Your learning goal has been created successfully.',
      });
      onClose();
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to create goal',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    },
  });

  // Get selected video details for display
  const getSelectedVideos = () => {
    const videos: { id: string; title: string }[] = [];
    for (const category of categories) {
      for (const collection of category.collections) {
        for (const video of collection.videos) {
          if (selectedVideoIds.includes(video.id)) {
            videos.push({ id: video.id, title: video.title });
          }
        }
      }
    }
    return videos;
  };

  const selectedVideos = getSelectedVideos();

  // Form validation
  const isValid = title.trim().length > 0 && targetDate && selectedVideoIds.length > 0 && color !== '';

  // Handle form submission
  const handleSubmit = () => {
    if (!isValid || !targetDate || !color) return;

    addGoalMutation.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      color,
      targetDate: targetDate.toISOString().split('T')[0],
      videoIds: selectedVideoIds,
    });
  };

  // Remove video from selection
  const removeVideo = (videoId: string) => {
    setSelectedVideoIds(selectedVideoIds.filter((id) => id !== videoId));
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
        <div className="bg-[#f9f5ed] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
          {/* Header */}
          <div className="sticky top-0 bg-[#f9f5ed] p-4  border-stone-200 flex items-center justify-between rounded-t-2xl">
            <h2 className="text-lg font-semibold text-gray-700">Create New Goal</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-stone-200/50 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Form Content */}
          <div className="py-4 px-7 space-y-5">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">
                Goal Title <span className="text-amber-600">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Master Linear Algebra"
                className="w-full border-b bg-transparent border-gray-300 focus:border-orange-600 px-3 py-2 text-sm focus:outline-none transition-colors"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">
                Description <span className="text-gray-400">(optional)</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a brief description of your learning goal..."
                rows={2}
                className="w-full border-b bg-transparent border-gray-300 focus:border-orange-600 px-3 py-2 text-sm focus:outline-none resize-none transition-colors"
              />
            </div>

            {/* Color */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">
                Goal Color <span className="text-amber-600">*</span>
              </label>
              <ColorPicker
                selectedColor={color}
                onColorChange={(color) => setColor(color as typeof GOAL_COLORS[number])}
              />
            </div>

            {/* Target Date */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">
                Target Date <span className="text-amber-600">*</span>
              </label>
              <DatePicker
                value={targetDate}
                onChange={setTargetDate}
                placeholder="Select target date"
                className="w-full"
                inputClassName="w-[50%] bg-transparent border-b border-gray-300 rounded-none border-t-0 border-x-0 hover:border-orange-400 px-3 py-2"
              />
            </div>

            {/* Videos */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">
                Videos <span className="text-amber-600">*</span>
              </label>

              {/* Selected Videos List */}
              {selectedVideos.length > 0 && (
                <div className="mb-3 space-y-2 max-h-40 overflow-y-auto">
                  {selectedVideos.map((video) => (
                    <div
                      key={video.id}
                      className="flex items-center justify-between bg-[#efede8] rounded-lg px-3 py-2"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Play className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="text-sm text-gray-700 truncate">
                          {video.title}
                        </span>
                      </div>
                      <button
                        onClick={() => removeVideo(video.id)}
                        className="p-1 hover:bg-stone-300 rounded transition-colors ml-2"
                      >
                        <X className="w-3.5 h-3.5 text-gray-400" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Videos Button */}
              <button
                type="button"
                onClick={() => setIsVideoSelectorOpen(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-stone-300 rounded-lg text-sm text-gray-600 hover:border-amber-400 hover:text-amber-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {selectedVideos.length > 0
                    ? 'Add More Videos'
                    : 'Select Videos from Library'}
                </span>
              </button>

              {selectedVideos.length > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  {selectedVideos.length} video{selectedVideos.length !== 1 ? 's' : ''} selected
                </p>
              )}
            </div>
          </div>

            {/* Footer */}
            <div className="sticky mt-2 bottom-0 bg-[#f9f5ed] p-4  border-stone-200 flex items-center justify-center rounded-b-2xl">
            <button
              onClick={handleSubmit}
              disabled={!isValid || addGoalMutation.isPending}
              className="px-4 py-2 button-color hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-full transition-colors flex items-center gap-2"
            >
              <CirclePlus className="w-4 h-4" />
              {addGoalMutation.isPending ? 'Adding...' : 'Add Goal'}
            </button>
            </div>
        </div>
      </div>

      {/* Video Selector Modal */}
      {isVideoSelectorOpen && (
        <VideoSelector
          categories={categories}
          selectedVideoIds={selectedVideoIds}
          onSelectionChange={setSelectedVideoIds}
          onClose={() => setIsVideoSelectorOpen(false)}
          onConfirm={() => setIsVideoSelectorOpen(false)}
        />
      )}
    </>
  );
}
