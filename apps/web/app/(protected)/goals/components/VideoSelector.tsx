'use client'

import { useState, useMemo } from 'react';
import { X, ChevronDown, ChevronRight, Check, Play, Clock, Plus } from 'lucide-react';
import { CategoryWithVideos, SelectableVideo } from '../types';
import DemoDisabled from '@/app/components/DemoDisabled';

interface VideoSelectorProps {
  categories: CategoryWithVideos[];
  selectedVideoIds: string[];
  onSelectionChange: (videoIds: string[]) => void;
  onClose: () => void;
  onConfirm: () => void;
  excludeVideoIds?: string[]; // Videos already in the goal (for editing)
  /** Confirming saves (adding to an existing goal), so the read-only demo keeps it inert. */
  confirmSaves?: boolean;
}

// Format duration from seconds to readable string
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

// Calculate progress percentage
function getProgressPercent(watchProgress: number, duration: number): number {
  return duration > 0 ? Math.round((watchProgress / duration) * 100) : 0;
}

export default function VideoSelector({
  categories,
  selectedVideoIds,
  onSelectionChange,
  onClose,
  onConfirm,
  confirmSaves = false,
  excludeVideoIds = [],
}: VideoSelectorProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());

  // Toggle category expansion
  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // Toggle collection expansion
  const toggleCollection = (collectionId: string) => {
    setExpandedCollections((prev) => {
      const next = new Set(prev);
      if (next.has(collectionId)) {
        next.delete(collectionId);
      } else {
        next.add(collectionId);
      }
      return next;
    });
  };

  // Toggle video selection
  const toggleVideo = (videoId: string) => {
    if (excludeVideoIds.includes(videoId)) return;

    if (selectedVideoIds.includes(videoId)) {
      onSelectionChange(selectedVideoIds.filter((id) => id !== videoId));
    } else {
      onSelectionChange([...selectedVideoIds, videoId]);
    }
  };

  // Select all videos in a collection
  const selectAllInCollection = (collection: { videos: SelectableVideo[] }) => {
    const collectionVideoIds = collection.videos
      .filter((v) => !excludeVideoIds.includes(v.id))
      .map((v) => v.id);
    const newSelected = new Set([...selectedVideoIds, ...collectionVideoIds]);
    onSelectionChange(Array.from(newSelected));
  };

  // Deselect all videos in a collection
  const deselectAllInCollection = (collection: { videos: SelectableVideo[] }) => {
    const collectionVideoIds = new Set(collection.videos.map((v) => v.id));
    onSelectionChange(selectedVideoIds.filter((id) => !collectionVideoIds.has(id)));
  };

  // Get total video count
  const totalVideos = useMemo(() => {
    let count = 0;
    for (const category of categories) {
      for (const collection of category.collections) {
        count += collection.videos.filter((v) => !excludeVideoIds.includes(v.id)).length;
      }
    }
    return count;
  }, [categories, excludeVideoIds]);

  const confirmButton = (
    <button
      onClick={onConfirm}
      disabled={selectedVideoIds.length === 0}
      className="px-4 py-2 button-color hover:bg-orange-700 text-base disabled:bg-stone-200 disabled:cursor-not-allowed text-white font-medium rounded-full transition-colors flex items-center gap-1"
    >
      <Plus className="w-4 h-4" />
      Add Videos
    </button>
  );

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-[#f9f5ed] rounded-2xl w-full max-w-[31rem] max-h-[80vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="p-4  border-stone-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-700">Select Videos</h2>
            <p className="text-sm text-gray-500">
              {selectedVideoIds.length} selected from {totalVideos} videos
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-stone-200/50 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Video List */}
        <div className="flex-1 overflow-y-auto p-4">
          {categories.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No videos found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {categories.map((category) => (
                <div key={category.id} className=" rounded-3xl overflow-hidden">
                  {/* Category Header */}
                  <button
                    onClick={() => toggleCategory(category.id)}
                    className="w-full flex items-center gap-3 p-3  hover:bg-stone-200/50 transition-colors"
                  >
                    {expandedCategories.has(category.id) ? (
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    )}
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="font-medium text-gray-800 text-sm">
                      {category.name}
                    </span>
                    <span className="text-xs text-gray-400 ml-auto">
                      {category.collections.reduce(
                        (sum, c) => sum + c.videos.filter((v) => !excludeVideoIds.includes(v.id)).length,
                        0
                      )}{' '}
                      videos
                    </span>
                  </button>

                  {/* Collections */}
                  {expandedCategories.has(category.id) && (
                    <div className="border-t border-stone-100">
                      {category.collections.map((collection) => {
                        const availableVideos = collection.videos.filter(
                          (v) => !excludeVideoIds.includes(v.id)
                        );
                        const selectedInCollection = availableVideos.filter((v) =>
                          selectedVideoIds.includes(v.id)
                        ).length;
                        const allSelected =
                          availableVideos.length > 0 &&
                          selectedInCollection === availableVideos.length;

                        return (
                          <div key={collection.id}>
                            {/* Collection Header */}
                            <div className="flex items-center gap-2 pl-8 pr-3 py-2  border-b border-stone-100">
                              <button
                                onClick={() => toggleCollection(collection.id)}
                                className="flex items-center gap-2 hover:bg-stone-200/50 p-1 rounded-3xl flex-1"
                              >
                                {expandedCollections.has(collection.id) ? (
                                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                                )}
                                <span className="text-sm text-gray-700 font-medium">
                                  {collection.title}
                                </span>
                              </button>
                              <span className="text-xs text-gray-400">
                                {selectedInCollection}/{availableVideos.length}
                              </span>
                              <button
                                onClick={() =>
                                  allSelected
                                    ? deselectAllInCollection(collection)
                                    : selectAllInCollection(collection)
                                }
                                className="text-xs text-orange-600 hover:text-orange-700 font-medium ml-2"
                              >
                                {allSelected ? 'Deselect all' : 'Select all'}
                              </button>
                            </div>

                            {/* Videos */}
                            {expandedCollections.has(collection.id) && (
                              <div className="pl-12 pr-3 py-1 space-y-1">
                                {collection.videos.map((video) => {
                                  const isExcluded = excludeVideoIds.includes(video.id);
                                  const isSelected = selectedVideoIds.includes(video.id);
                                  const progress = getProgressPercent(
                                    video.watchProgress,
                                    video.duration
                                  );

                                  return (
                                    <button
                                      key={video.id}
                                      onClick={() => toggleVideo(video.id)}
                                      disabled={isExcluded}
                                      className={`
                                        w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors
                                        ${isExcluded ? 'opacity-50 cursor-not-allowed' : 'hover:bg-stone-200/50'}
                                        ${isSelected ? 'bg-amber-50' : ''}
                                      `}
                                    >
                                      {/* Checkbox */}
                                      <div
                                        className={`
                                          w-4 h-4 rounded border flex items-center justify-center flex-shrink-0
                                          ${
                                            isSelected
                                              ? 'bg-orange-500 border-orange-500'
                                              : 'border-gray-300'
                                          }
                                          ${isExcluded ? 'bg-gray-200 border-gray-200' : ''}
                                        `}
                                      >
                                        {(isSelected || isExcluded) && (
                                          <Check className="w-3 h-3 text-white" />
                                        )}
                                      </div>

                                      {/* Video Info */}
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-700 truncate">
                                          {video.title}
                                        </p>
                                        <div className="flex items-center gap-3 text-xs text-gray-400">
                                          <span className="flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {formatDuration(video.duration)}
                                          </span>
                                          <span className="flex items-center gap-1">
                                            <Play className="w-3 h-3" />
                                            {progress}% watched
                                          </span>
                                        </div>
                                      </div>

                                      {isExcluded && (
                                        <span className="text-xs text-gray-400">
                                          Already added
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3  border-stone-200 flex items-center justify-center">
            {confirmSaves ? <DemoDisabled>{confirmButton}</DemoDisabled> : confirmButton}
        </div>
      </div>
    </div>
  );
}
