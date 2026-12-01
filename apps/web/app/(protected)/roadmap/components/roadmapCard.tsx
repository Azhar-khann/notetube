'use client'
import { useState } from 'react';
import { Trash2, ExternalLink, MoreHorizontal, Notebook, Clock, FileText } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteRoadmap } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import Link from 'next/link';
import DemoDisabled from '@/app/components/DemoDisabled';

interface RoadmapCardProps {
  title: string;
  overview: string;
  roadmapId: string;
  createdAt: string;
  topicsCount: number;
  resourcesCount: number;
  estimatedDuration: string;
  skillsCount: number;
  topSkills: string[];
  
}

export default function RoadmapCard({ title, overview, roadmapId, createdAt, topicsCount, resourcesCount, estimatedDuration, skillsCount, topSkills }: RoadmapCardProps) {
  const [openDropdown, setOpenDropdown] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const deleteRoadmapMutation = useMutation({
    mutationFn: (id: string) => deleteRoadmap(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
      toast({
        title: "Success",
        description: "Roadmap deleted successfully.",
      });
      setOpenDropdown(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete roadmap.",
        variant: "destructive",
      });
    }
  });

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    deleteRoadmapMutation.mutate(roadmapId);
  };

  return (
    <Link
      href={`/roadmap/${roadmapId}`}
      className="rounded-r-3xl lg:max-w-[22rem] rounded-l-lg border cursor-pointer relative hover:shadow-lg p-6 min-h-[320px] flex flex-col bg-[#f9f8f3] border-gray-300"
      style={{
        transition: "border-color .3s, background-color .3s",
        transformOrigin: "center top",
        willChange: "transform, width, height",
      }}
    >
      <div
        className="w-full flex flex-col h-full"
        style={{
          opacity: 1,
          transition: "opacity 0.2s",
        }}
      >
        {/* Header with Date and Menu */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">
              {createdAt}
            </span>
            
          </div>
          
          {/* Dropdown Menu */}
          <div className="relative flex-shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setOpenDropdown(!openDropdown);
              }}
              className="hover:bg-white hover:p-2 rounded-full transition-all group"
              disabled={deleteRoadmapMutation.isPending}
            >
              <MoreHorizontal className="w-5 h-5 text-gray-500 group-hover:text-gray-700" strokeWidth={2} />
            </button>

            {openDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setOpenDropdown(false);
                  }} 
                />
                <div className="absolute -right-[15px] p-1 top-full mt-1 bg-[#fbf6ec] border border-gray-200 rounded-2xl shadow-lg min-w-[160px] z-20 overflow-hidden">
                  <Link
                    href={`/roadmap/${roadmapId}`}
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    className="w-full px-4 py-2.5 rounded-full text-left text-sm text-gray-600 hover:bg-orange-100 flex items-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open
                  </Link>
                  <DemoDisabled side="bottom" className="flex w-full">
                  <button
                    onClick={handleDelete}
                    disabled={deleteRoadmapMutation.isPending}
                    className="w-full px-4 py-2.5 rounded-full text-left text-sm text-amber-700 hover:bg-orange-100 flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    {deleteRoadmapMutation.isPending ? 'Deleting...' : 'Delete'}
                  </button>
                  </DemoDisabled>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Content Section */}
        <div className="flex-1">
          <h3 className="font-medium text-medium line-clamp-2 text-gray-600 mb-3 leading-tight">
            {title}
          </h3>
          <p className="text-gray-500 font-normal line-clamp-3 text-sm leading-relaxed mb-3">
            {overview}
          </p>

          {/* Skills Preview */}
          <div className="grid grid-cols-2 gap-1.5 mb-3 mt-6">
            {topSkills.slice(0, 3).map((skill, index) => {
              const TOPIC_COLORS = [
              '#10B981', // Green
              '#3B82F6', // Blue
              '#F59E0B', // Amber
              '#EF4444', // Red
              '#8B5CF6', // Violet
              '#EC4899', // Pink
              '#14B8A6', // Teal
              '#F97316', // Orange
              '#6366F1', // Indigo
              '#84CC16', // Lime
              ];
              
              const color = TOPIC_COLORS[index % TOPIC_COLORS.length];
              
              return (
              <span
              key={index}
              className="text-[11px] line-clamp-1 border text-gray-600 border-gray-300  px-2 py-0.5 rounded-full"
              style={{
              backgroundColor: `${color}20`,
              
              }}
              >
              {skill}
              </span>
              );
            })}
            {skillsCount > 3 && (
              <span className="text-[11px] px-2 py-0.5 text-gray-500">
              +{skillsCount - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Bottom Section with Stats */}
        <div className="mt-auto pt-4 border-t border-gray-200 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-600">
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>{topicsCount} Topics</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Notebook className="w-3.5 h-3.5" />
              <span>{resourcesCount} Resources</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Clock className="w-3.5 h-3.5" />
            <span>{estimatedDuration}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}