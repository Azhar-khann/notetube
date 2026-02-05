'use client'

import { Calendar, Play, Clock, MoreHorizontal, Trash2, ExternalLink, Hourglass } from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { Goal } from '../types';
import { deleteGoal } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import AlertDialog from '@/app/components/AlertDialog';
import { formatDate, formatDuration } from '@/lib/utils';

const VIDEO_TAG_COLORS = ['#10b98120', '#3ba9f620', '#f5db0b20'];

interface GoalCardProps {
  goal: Goal;
  onExpand: () => void;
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
    return { text: `${diffDays} days left`, isOverdue: false, isDueSoon: true };
  }
  return { text: `${diffDays} days left`, isOverdue: false, isDueSoon: false };
}

// Calculate total duration
function getTotalDuration(videos: { duration: number }[]): string {
  const totalSeconds = videos.reduce((sum, v) => sum + v.duration, 0);
  return formatDuration(totalSeconds);
}

export default function GoalCard({ goal, onExpand }: GoalCardProps) {
  const [openDropdown, setOpenDropdown] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const daysInfo = getDaysRemaining(goal.targetDate);

  // Delete mutation
  const deleteMutation = useMutation({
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
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to delete goal',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    },
  });

  const handleDelete = () => {
    deleteMutation.mutate();
  };

  // Prepare pie chart data - show 100% if goal is completed
  const pieData = [
    { name: 'Completed', value: goal.completed ? 100 : goal.progressPercentage },
    { name: 'Remaining', value: goal.completed ? 0 : 100 - goal.progressPercentage }
  ];

  return (
    <>
      <div
        onClick={onExpand}
        className="rounded-r-3xl lg:max-w-[22rem] rounded-l-lg border cursor-pointer relative hover:shadow-lg p-6 min-h-[320px] flex flex-col bg-[#f9f7f1] border-gray-300 transition-all duration-300"
      >
        <div className="w-full flex flex-col h-full">
          {/* Header with Date and Menu */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-xs text-gray-500 font-medium">
                {formatDate(goal.createdAt)}
              </span>
            </div>

            {/* Dropdown Menu */}
            <div className="relative flex-shrink-0">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDropdown(!openDropdown);
                }}
                className="hover:bg-white hover:p-2 rounded-full transition-all group"
              >
                <MoreHorizontal className="w-5 h-5 text-gray-500 group-hover:text-gray-700" strokeWidth={2} />
              </button>

              {openDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenDropdown(false);
                    }}
                  />
                  <div className="absolute -right-[15px] p-1 top-full mt-1 bg-[#fbf6ec] border border-gray-200 rounded-2xl shadow-lg min-w-[160px] z-20 overflow-hidden">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onExpand();
                        setOpenDropdown(false);
                      }}
                      className="w-full px-4 py-2.5 rounded-full text-left text-sm text-gray-600 hover:bg-orange-100 flex items-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDeleteConfirm(true);
                        setOpenDropdown(false);
                      }}
                      className="w-full px-4 py-2.5 rounded-full text-left text-sm text-amber-700 hover:bg-orange-100 flex items-center gap-2 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Content Section */}
          <div className="flex-1">
            <div className="flex items-start gap-2 mb-3">
              <div
                className="w-2 h-4 rounded-full mt-1.5 flex-shrink-0"
                style={{ backgroundColor: goal.color }}
              />
              <h3 className="font-medium text-medium line-clamp-2 text-gray-600 leading-tight">
                {goal.title}
              </h3>
            </div>
            {goal.description && (
              <p className="text-gray-500 font-normal line-clamp-3 text-sm leading-relaxed mb-3">
                {goal.description}
              </p>
            )}

            {/* Video Tags Preview */}
            <div className="grid grid-cols-2 gap-1.5 mb-3 mt-6">
              {goal.videos.slice(0, 3).map((video, index) => (
                <span
                  key={video.id}
                  className="text-[11px] line-clamp-1 border px-2 py-1 rounded-full text-gray-600 border-gray-300"
                  style={{
                    backgroundColor: VIDEO_TAG_COLORS[index % VIDEO_TAG_COLORS.length],
                  }}
                >
                  {video.title}
                </span>
              ))}
              {goal.videos.length > 3 && (
                <span className="text-[11px] px-2 py-0.5 text-gray-500">
                  +{goal.videos.length - 3} more
                </span>
              )}
            </div>
          </div>

          {/* Bottom Section with Stats */}
          <div className="mt-auto pt-4 border-t border-gray-200 space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <div className="flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" />
                <span>{goal.completedVideos}/{goal.totalVideos} Videos</span>
              </div>
              <div className="flex items-center gap-1.5">
                {/* Small Pie Chart */}
                <div className="relative w-8 h-8">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={8}
                        outerRadius={14}
                        startAngle={90}
                        endAngle={-270}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? goal.color : '#E5E7EB'} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <span className="font-medium text-gray-600/90 text-xs">
                  {goal.completed ? 100 : goal.progressPercentage}%
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{getTotalDuration(goal.videos)}</span>
              </div>
                <div className="flex items-center gap-1.5">
                <Hourglass className={`w-3.5 h-3.5 ${goal.completed ? 'text-green-600' : ''}`} />
                <span
                  className={
                  goal.completed
                    ? 'text-green-600 font-medium'
                    : daysInfo.isOverdue
                    ? 'text-red-500 font-medium'
                    : daysInfo.isDueSoon
                    ? 'text-amber-600 font-medium'
                    : ''
                  }
                >
                  {goal.completed
                  ? 'Completed'
                  : daysInfo.text}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AlertDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Goal?"
        description="This action cannot be undone."
        itemName={goal.title}
        variant="danger"
        confirmText={deleteMutation.isPending ? 'Deleting...' : 'Delete'}
        cancelText="Cancel"
      />
    </>
  );
}
