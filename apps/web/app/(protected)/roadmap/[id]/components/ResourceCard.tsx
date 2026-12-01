'use client'

import { useState } from 'react';
import { Star, Clock, List, PlayCircleIcon, MoreHorizontal, Edit, Trash2, Check } from 'lucide-react';
import { VideoResource } from '../types';
import { formatDate, truncateText } from '@/lib/utils';
import AddContent from '@/app/(protected)/components/AddContent';
import DemoDisabled from '@/app/components/DemoDisabled';

interface ResourceCardProps {
  resource: VideoResource;
  topicColor: string;
  onToggleComplete: (resourceId: string, completed: boolean) => void;
  onEdit: (resource: VideoResource) => void;
  onDelete: (resourceId: string, resourceName: string) => void;
  isUpdating?: boolean;
}

export default function ResourceCard({
  resource,
  topicColor,
  onToggleComplete,
  onEdit,
  onDelete,
  isUpdating = false
}: ResourceCardProps) {
  const [openDropdown, setOpenDropdown] = useState(false);

  const handleToggleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (resource.id && !isUpdating) {
      onToggleComplete(resource.id, !resource.completed);
    }
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOpenDropdown(false);
    onEdit(resource);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOpenDropdown(false);
    if (resource.id) {
      onDelete(resource.id, resource.name);
    }
  };

  return (
    <div
      className={`bg-stone-100/70 max-w-[26rem] h-fit rounded-l-md rounded-r-2xl sm:rounded-r-3xl p-4 sm:p-5 md:p-6 border border-gray-200 hover:shadow-xl transition-all relative group ${
        resource.completed ? 'opacity-75' : ''
      }`}
    >
      <div className="mb-6 sm:mb-7 md:mb-8">
        <div className="flex items-center justify-between mb-4">
          <span
            className="text-[9px] border border-gray-300 sm:text-xs px-2 py-1 rounded-full inline-block"
            style={{
              backgroundColor: `${topicColor}20`,
              color: '#565e69',
            }}
          >
            By {truncateText(resource.channel, 22)}
          </span>

          {/* Dropdown Menu next to channel */}
          {resource.id && (
            <div className="relative">
              <DemoDisabled side="bottom" align="end">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setOpenDropdown(!openDropdown);
                }}
                className="hover:bg-white mt-2 mr-0.5 hover:p-2 rounded-full transition-all"
              >
                <MoreHorizontal className="w-6 h-6 text-gray-500 hover:text-gray-700" strokeWidth={2} />
              </button>
              </DemoDisabled>

              {openDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setOpenDropdown(false);
                    }}
                  />
                  <div className="absolute right-0 top-full mt-1 bg-[#fbf6ec] border border-gray-200 rounded-2xl shadow-lg min-w-[140px] z-30 overflow-hidden p-1">
                    <button
                      onClick={handleEdit}
                      className="w-full px-4 py-2.5 rounded-full text-left text-sm text-gray-600 hover:bg-orange-100 flex items-center gap-2 transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={handleDelete}
                      className="w-full px-4 py-2.5 rounded-full text-left text-sm text-amber-700 hover:bg-orange-100 flex items-center gap-2 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className='flex items-start justify-between gap-3 sm:gap-4'>
          <a
            href={resource.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group/link gap-2 mb-2 flex-1"
          >
            <h3 className={`font-semibold inline text-sm sm:text-base text-gray-600 leading-tight line-clamp-2 group-hover/link:text-amber-700 transition-colors ${
              resource.completed ? 'line-through' : ''
            }`}>
              {resource.name}
            </h3>
          </a>
          <div className="flex items-center gap-2 flex-shrink-0">
            <AddContent 
              contentType={resource.type} 
              link={resource.link}
              className="p-2 rounded-lg bg-[#ececec] hover:bg-[#e0ded9] text-[#797e8b] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {resource.id && (
              <DemoDisabled side="bottom" align="end">
              <button
                onClick={handleToggleComplete}
                disabled={isUpdating}
                className={`flex-shrink-0 p-2 rounded-lg transition-all disabled:opacity-50 ${
                  resource.completed
                    ? 'bg-yellow-600 text-white'
                    : 'bg-[#ececec] text-[#797e8b] hover:bg-[#e0ded9] hover:text-gray-600'
                }`}
                title={resource.completed ? 'Mark as incomplete' : 'Mark as complete'}
              >
                <Check className="w-4 h-4" />
              </button>
              </DemoDisabled>
            )}
          </div>
        </div>
        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-3 mt-3 mb-1.5 sm:mb-2">
          {resource.overview}
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-gray-500 flex-wrap">
        <div className="flex items-center gap-1 px-2 py-1 rounded-full">
          {resource.type === 'playlist' ? (
            <List className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
          ) : (
            <PlayCircleIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
          )}
          <span className="font-medium text-gray-700 capitalize">{resource.type}</span>
        </div>
        <div className="flex items-center gap-1">
          <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 text-amber-400" />
          <span className="font-medium text-gray-700">{resource.rating.toFixed(1)}</span>
        </div>
        <span>•</span>
        <div className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>{resource.totalduration}</span>
        </div>
      </div>

      {/* Completion Badge */}
      {resource.completed && resource.completedAt && (
        <div className="mt-3 pt-3 border-t border-gray-300">
          <span className="text-[10px] sm:text-xs text-green-600 font-medium">
            ✓ Completed {formatDate(resource.completedAt)}
          </span>
        </div>
      )}
    </div>
  );
}
