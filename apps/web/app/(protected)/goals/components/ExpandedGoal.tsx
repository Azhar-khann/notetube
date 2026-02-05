'use client'

import { useState } from 'react';
import { X, Calendar, ExternalLink, Clock, Play, Settings, CirclePlus, CircleCheck } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import DatePicker from './DatePicker';
import ColorPicker from './ColorPicker';
import VideoSelector from './VideoSelector';
import VideoPieChart from './VideoPieChart';
import { Goal, UpdateGoalData } from '../types';
import { fetchCategoriesWithVideos, updateGoal, deleteGoal, addVideosToGoal, removeVideoFromGoal } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { formatDate, formatDuration } from '@/lib/utils';

interface ExpandedGoalProps {
  goal: Goal;
  onClose: () => void;
}


// Calculate days remaining
function getDaysRemaining(targetDate: string): { text: string; isOverdue: boolean; isDueSoon: boolean } {
  const now = new Date();
  const target = new Date(targetDate);
  const diffTime = target.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `${Math.abs(diffDays)} days overdue`, isOverdue: true, isDueSoon: false };
  } else if (diffDays === 0) {
    return { text: 'Due today', isOverdue: false, isDueSoon: true };
  } else if (diffDays <= 7) {
    return { text: `${diffDays} days remaining`, isOverdue: false, isDueSoon: true };
  }
  return { text: `${diffDays} days remaining`, isOverdue: false, isDueSoon: false };
}

export default function ExpandedGoal({ goal, onClose }: ExpandedGoalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(goal.title);
  const [editDescription, setEditDescription] = useState(goal.description || '');
  const [editColor, setEditColor] = useState(goal.color);
  const [editTargetDate, setEditTargetDate] = useState<Date | undefined>(
    new Date(goal.targetDate)
  );
  const [isVideoSelectorOpen, setIsVideoSelectorOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const daysInfo = getDaysRemaining(goal.targetDate);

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

  // Update goal mutation
  const updateGoalMutation = useMutation({
    mutationFn: async (data: UpdateGoalData) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return updateGoal(token, goal.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: 'Goal updated',
        description: 'Your goal has been updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to update goal',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    },
  });

  // Delete goal mutation
  const deleteGoalMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return deleteGoal(token, goal.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: 'Goal deleted',
        description: 'Your goal has been deleted successfully.',
      });
      onClose();
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to delete goal',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    },
  });

  // Add videos to goal mutation
  const addVideosMutation = useMutation({
    mutationFn: async (videoIds: string[]) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return addVideosToGoal(token, goal.id, videoIds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: 'Videos added',
        description: 'Videos have been added to your goal.',
      });
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to add videos',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    },
  });

  // Remove video from goal mutation
  const removeVideoMutation = useMutation({
    mutationFn: async (videoId: string) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return removeVideoFromGoal(token, goal.id, videoId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: 'Video removed',
        description: 'Video has been removed from your goal.',
      });
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to remove video',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    },
  });

  // Progress pie chart data - show 100% if goal is completed
  const progressData = [
    { name: 'Completed', value: goal.completed ? 100 : goal.progressPercentage },
    { name: 'Remaining', value: goal.completed ? 0 : 100 - goal.progressPercentage },
  ];


  // Handle save edits
  const handleSave = async () => {
    const updates: UpdateGoalData = {};

    if (editTitle !== goal.title) updates.title = editTitle;
    if (editDescription !== (goal.description || '')) updates.description = editDescription;
    if (editColor !== goal.color) updates.color = editColor;
    if (editTargetDate) {
      // Format date as YYYY-MM-DD in local timezone to avoid UTC conversion issues
      const year = editTargetDate.getFullYear();
      const month = String(editTargetDate.getMonth() + 1).padStart(2, '0');
      const day = String(editTargetDate.getDate()).padStart(2, '0');
      updates.targetDate = `${year}-${month}-${day}`;
    }

    if (Object.keys(updates).length > 0) {
      await updateGoalMutation.mutateAsync(updates);
    }
    setIsEditing(false);
  };

  // Handle cancel edits
  const handleCancelEdit = () => {
    setEditTitle(goal.title);
    setEditDescription(goal.description || '');
    setEditColor(goal.color);
    setEditTargetDate(new Date(goal.targetDate));
    setIsEditing(false);
  };

  // Handle add videos
  const handleConfirmAddVideos = () => {
    if (selectedVideoIds.length > 0) {
      addVideosMutation.mutate(selectedVideoIds);
    }
    setSelectedVideoIds([]);
    setIsVideoSelectorOpen(false);
  };

  // Get existing video IDs for exclusion
  const existingVideoIds = goal.videos.map((v) => v.id);

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
        <div className="bg-[#f9f5ed] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-xl flex flex-col pl-2">
          {/* Header */}
          <div className="p-4  flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-3 h-8 rounded-full"
                style={{ backgroundColor: isEditing ? editColor : goal.color }}
              />
              {isEditing ? (
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="text-lg font-semibold w-80 text-gray-800 border-b border-orange-400 focus:outline-none bg-transparent"
                />
              ) : (
                <h2 className="text-xl font-medium font-serif text-gray-600">{goal.title}</h2>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-stone-200/50 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Progress Overview */}
            <div className="flex items-center gap-6">
              {/* Pie Chart */}
              <div className="w-24 h-24">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={progressData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius="60%"
                      outerRadius="100%"
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={2}
                    >
                      <Cell key="completed" fill={goal.color} />
                      <Cell key="remaining" fill="#E5E7EB" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Stats */}
              <div className="flex-1">
                <div className="text-3xl font-bold text-gray-600 mb-1">
                  {goal.completed ? 100 : goal.progressPercentage}%
                </div>
                <p className="text-sm text-gray-500">
                  {goal.completedVideos} of {goal.totalVideos} videos completed
                </p>
                <div
                  className={`text-sm mt-2 flex items-center gap-1 ${
                    goal.completed
                      ? 'text-green-600'
                      : daysInfo.isOverdue
                      ? 'text-red-500'
                      : daysInfo.isDueSoon
                      ? 'text-amber-600'
                      : 'text-gray-500'
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  <span>
                    {goal.completed
                      ? goal.completedAt
                        ? `Completed on ${formatDate(goal.completedAt)}`
                        : 'Goal completed!'
                      : daysInfo.text}
                  </span>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              {isEditing ? (
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Add a description..."
                  rows={2}
                  className="w-full border-b bg-transparent border-gray-300 focus:border-orange-600 px-3 py-2 text-sm focus:outline-none resize-none transition-colors"
                />
              ) : (
                <p className="text-sm text-gray-600">
                  {goal.description || 'No description'}
                </p>
              )}
            </div>

            {/* Edit Section */}
            {isEditing && (
              <div className="space-y-4 p-4 rounded-xl">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Goal Color
                  </label>
                  <ColorPicker selectedColor={editColor} onColorChange={setEditColor} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Target Date
                  </label>
                  <DatePicker
                    value={editTargetDate}
                    onChange={setEditTargetDate}
                    className="w-full"
                    inputClassName="w-[50%] bg-transparent border-b border-gray-300 rounded-none border-t-0 border-x-0 hover:border-orange-400 px-3 py-2"
                  />
                </div>
              </div>
            )}

            {/* Videos List */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-700">
                  Videos ({goal.videos.length})
                </label>
                <button
                  onClick={() => setIsVideoSelectorOpen(true)}
                  className="flex items-center gap-1 text-sm text-[#c6613f] hover:text-orange-700 font-medium"
                >
                  <CirclePlus className="w-4 h-4" />
                  Add Videos
                </button>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {goal.videos.map((video) => {
                  // If video is marked completed, show 100%; otherwise calculate from progress
                  const progressPercent = video.completed
                    ? 100
                    : video.duration > 0
                      ? Math.round((video.watchProgress / video.duration) * 100)
                      : 0;

                  return (
                    <div
                      key={video.id}
                      className="flex items-center hover:bg-stone-200/50 gap-3 p-3  rounded-xl group"
                    >
                      <VideoPieChart
                        watchProgress={video.watchProgress}
                        duration={video.duration}
                        size={36}
                        completed={video.completed}
                      />

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {video.title}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(video.duration)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Play className="w-3 h-3" />
                            {progressPercent}% watched
                          </span>
                          <span className="text-gray-400">
                            {video.completed || video.completedAt
                              ? `Completed ${video.completedAt ? formatDate(video.completedAt) : ''}`
                              : 'In progress'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <a
                          href={`/collection/${video.collectionId}/video/${video.id}`}
                          className="p-1.5 hover:bg-stone-200 rounded-full transition-colors"
                          title="Open video"
                        >
                          <ExternalLink className="w-4 h-4 text-gray-400" />
                        </a>
                        <button
                          onClick={() => removeVideoMutation.mutate(video.id)}
                          className="p-1.5 hover:bg-red-100 rounded-lg transition-colors"
                          title="Remove from goal"
                        >
                          <X className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {goal.videos.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500">No videos in this goal</p>
                    <button
                      onClick={() => setIsVideoSelectorOpen(true)}
                      className="mt-2 text-sm text-orange-600 hover:text-orange-700 font-medium"
                    >
                      Add videos to track your progress
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-stone-200 flex items-center justify-center">
            {isEditing ? (
                <div className="flex items-center justify-between w-full">
                <button
                  onClick={handleCancelEdit}
                  disabled={updateGoalMutation.isPending}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={updateGoalMutation.isPending || !editTitle.trim()}
                  className="px-4 py-2 button-color hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-full transition-colors flex items-center gap-2"
                >
                  <CircleCheck className="w-4 h-4" />
                  {updateGoalMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
                </div>
            ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-2 button-color hover:bg-orange-700 text-white font-medium rounded-full transition-colors flex items-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  Edit Goal
                </button>
            )}
          </div>
        </div>
      </div>

      {/* Video Selector Modal */}
      {isVideoSelectorOpen && (
        <VideoSelector
          categories={categories}
          selectedVideoIds={selectedVideoIds}
          onSelectionChange={setSelectedVideoIds}
          onClose={() => {
            setSelectedVideoIds([]);
            setIsVideoSelectorOpen(false);
          }}
          onConfirm={handleConfirmAddVideos}
          excludeVideoIds={existingVideoIds}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f9f5ed] rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Delete Goal?</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete &quot;{goal.title}&quot;? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteGoalMutation.mutate();
                  setShowDeleteConfirm(false);
                }}
                disabled={deleteGoalMutation.isPending}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 disabled:bg-gray-300 text-white font-medium rounded-full transition-colors"
              >
                {deleteGoalMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
