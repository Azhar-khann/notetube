'use client'
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, BarChart3, Info, Trash2, Pencil } from 'lucide-react';
import { IconPencil } from '@tabler/icons-react';
import { updateCollection, deleteCollection } from '../apiCalls';
import { Collection } from '../types';
import { truncateText, formatRelativeTime } from '@/lib/utils';
import GeneralModal from '@/app/components/GeneralModal';
import AlertDialog from '@/app/components/AlertDialog';
import { useAuth } from '@clerk/nextjs';

interface CollectionCardProps {
  collection: Collection;
  isLoaded: boolean;
}

export default function CollectionCard({
  collection,
  isLoaded,
}: CollectionCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { getToken } = useAuth();
  const [editingCollection, setEditingCollection] = useState(false);
  const [editForm, setEditForm] = useState({
    title: collection.title,
    description: collection.description
  });
  const [openDropdown, setOpenDropdown] = useState(false);
  const [showContentModal, setShowContentModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showSubjectInfo, setShowSubjectInfo] = useState(false);
  
  // Update collection mutation
  const updateCollectionMutation = useMutation({
    mutationFn: async ({ collectionId, data }: { collectionId: string; data: { title: string; description: string } }) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return updateCollection(token, collectionId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setEditingCollection(false);
    },
    onError: (error) => {
      console.error('Failed to update collection:', error);
      alert('Failed to update collection. Please try again.');
    }
  });

  // Delete collection mutation
  const deleteCollectionMutation = useMutation({
    mutationFn: async (collectionId: string) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return deleteCollection(token, collectionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (error) => {
      console.error('Failed to delete collection:', error);
      alert('Failed to delete collection. Please try again.');
    }
  });

  

  const getSubjectHexColor = (subject: string) => {
    const colorMap = {
      mathematics: '#22c55e',
      science: '#eab308',
      engineering: '#10b981',
      'social science': '#f43f5e',
      humanities: '#f97316',
      'computer science': '#8b5cf6',
    };
    return colorMap[subject.toLowerCase() as keyof typeof colorMap] || '#6b7280';
  };

  const handleCardClick = () => {
    if (!editingCollection) {
      if (collection.lastWatchedVideo) {
        router.push(`/collection/${collection.id}/video/${collection.lastWatchedVideo.id}`);
      } else {
        // If no last watched video, go to collection overview page
        router.push(`/collection/${collection.id}`);
      }
    }
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (collection.lastWatchedVideo) {
      router.push(`/collection/${collection.id}/video/${collection.lastWatchedVideo.id}`);
    } else {
      // If no last watched video, go to collection overview page
      router.push(`/collection/${collection.id}`);
    }
  };

  const handleEditCollection = () => {
    setEditingCollection(true);
    setEditForm({ title: collection.title, description: collection.description });
    setOpenDropdown(false);
  };

  const handleSaveEdit = () => {
    updateCollectionMutation.mutate({
      collectionId: collection.id,
      data: editForm
    });
  };

  const handleDeleteCollection = () => {
    setShowDeleteDialog(true);
    setOpenDropdown(false);
  };

  const handleConfirmDelete = () => {
    deleteCollectionMutation.mutate(collection.id);
  };

  const handleCancelEdit = () => {
    setEditingCollection(false);
    setEditForm({ title: collection.title, description: collection.description });
  };

  // Calculate progress based on last watched video or completed videos
  let progress = 0;
  let progressLabel = '';
  
  if (collection.lastWatchedVideo) {
    const { duration, watchProgress } = collection.lastWatchedVideo;
    progress = Math.round((watchProgress / duration) * 100);
    progressLabel = `${progress}% watched`;
  } else {
    // Fallback to overall collection progress
    progress = Math.round((collection.completedVideos / collection.videoCount) * 100);
    progressLabel = `${collection.completedVideos}/${collection.videoCount} videos`;
  }

  const isTitleTruncated = collection.title.length > 40;
  const isDescriptionTruncated = collection.description.length > 80;

  return (
    <>
      <div 
        className="bg-stone-100/70 max-w-[25rem] h-fit rounded-l-md rounded-r-3xl p-6 border border-gray-300/70 hover:shadow-xl transition-shadow cursor-pointer relative group"
        onClick={handleCardClick}
      >
        {/* Subject Tag and Options Menu */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span
          className="text-[11px] border border-gray-300 text-gray-600  px-2 py-[0.2rem] rounded-full inline-block"
          style={{
            backgroundColor: `${getSubjectHexColor(collection.subject)}17`,
          }}
              >
          • {truncateText(collection.subject, 20)}
              </span>
          <button
          onClick={(e) => {
            e.stopPropagation();
            setShowSubjectInfo(!showSubjectInfo);
          }}
          className="relative"
          
           >
          <Info className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600 transition-colors" />
          {showSubjectInfo && (
            <div className="absolute left-0 top-6 z-20 w-64 p-3 bg-[#f9f5ed] border border-gray-200 rounded-2xl shadow-lg text-xs text-gray-600">
              <p className="font-medium mb-1">Subject Category</p>
              <p>This tag represents the academic discipline of your collection.</p>
            </div>
          )}
              </button>
            </div>
          
          </div>

          {/* Editable - Title and Description */}
          {editingCollection ? (
            <div className="mb-4">
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="w-full font-medium text-gray-900 mb-2 border-b border-gray-200 bg-[#fbf9f473]  px-3 py-1 text-sm outline-none"
                onClick={(e) => e.stopPropagation()}
              />
              <textarea
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full text-sm text-gray-600 border-b border-gray-200 bg-[#fbf9f473]  px-3 py-1 resize-none outline-none"
                rows={2}
                onClick={(e) => e.stopPropagation()}
              />
              <div className="flex gap-2 mt-2">
                <button
            onClick={(e) => {
              e.stopPropagation();
              handleSaveEdit();
            }}
            disabled={updateCollectionMutation.isPending}
            className="px-3 py-1 button-color text-white text-xs rounded-full hover:bg-orange-700 disabled:opacity-50"
                >
            {updateCollectionMutation.isPending ? 'Saving...' : 'Save'}
                </button>
                <button
            onClick={(e) => {
              e.stopPropagation();
              handleCancelEdit();
            }}
            className="px-3 py-1 bg-gray-200 text-gray-700 text-xs rounded-full hover:bg-gray-300/75"
                >
            Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mb-4">
              {/* Title with Edit Menu side by side */}
              <div className="flex items-start justify-between gap-2 ">
                <div
            className={`flex-1 transition-all duration-200 ${
              isTitleTruncated ? 'cursor-pointer hover:bg-stone-200/50 hover:rounded-2xl hover:px-3 hover:py-1' : ''
            }`}
            onClick={(e) => {
              if (isTitleTruncated) {
                e.stopPropagation();
                setShowContentModal(true);
              }
            }}
                >
            <h3 className="font-medium text-gray-600 line-clamp-1 leading-tight">
              {collection.title}
            </h3>
                </div>
                
                {/* Edit Menu */}
                <div className="relative flex-shrink-0 bottom-1.5">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setOpenDropdown(!openDropdown);
              }}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            >
              <div className="flex items-center gap-1 ">
                <IconPencil className="w-5 h-5 text-gray-500" strokeWidth={2}/>
                <span className="text-xs text-gray-500">edit</span>
              </div>
            </button>
            
            {/* Dropdown Menu */}
            {openDropdown && (
              <div className="absolute right-0 top-8  bg-[#f9f5ed]  px-1 py-3 border border-gray-200 rounded-2xl shadow-md  min-w-[120px] z-10">
                <button 
                  onClick={(e) => {
              e.stopPropagation();
              handleEditCollection();
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-gray-600 hover:bg-orange-100 hover:rounded-3xl flex items-center gap-2"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
                <button 
                  onClick={(e) => {
              e.stopPropagation();
              handleDeleteCollection();
                  }}
                  disabled={deleteCollectionMutation.isPending}
                  className="w-full px-3 py-2 text-left text-sm text-[#bf6332] hover:bg-orange-100 hover:rounded-3xl  flex items-center gap-2 disabled:opacity-50"
                >
                  <Trash2 className="w-3 h-3" />
                  {deleteCollectionMutation.isPending ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            )}
                </div>
              </div>
              
              <div
                className={`transition-all duration-200 ${
            isDescriptionTruncated ? 'cursor-pointer hover:bg-stone-200/50 hover:rounded-2xl hover:px-3 hover:py-2' : ''
                }`}
                onClick={(e) => {
            if (isDescriptionTruncated) {
              e.stopPropagation();
              setShowContentModal(true);
            }
                }}
              >
                <p className="text-sm text-gray-600 leading-relaxed line-clamp-2">
            {collection.description}
                </p>
              </div>
            </div>
          )}

        {/* Stats */}
        <div className="flex items-center justify-between text-sm mb-3">
          <div className="flex items-center gap-3 text-gray-500">
            <span>{collection.videoCount} videos</span>
            <span>•</span>
            <span>{collection.completedVideos} completed</span>
          </div>
          
            {/* Overall Quiz Score */}
            <div className="flex items-center gap-1">
            <BarChart3 className="w-4 h-4 text-green-600" />
            <span className="text-green-600 font-medium text-sm">
              {collection.overallQuizScore || 0}%
            </span>
            <div className='flex items-center gap-1'>
              <span className="text-gray-500 sm:block hidden text-xs">
              ({collection.quizzesCompleted || 0}/{collection.totalQuizzes || 0} ) </span>

              <span className='hidden 2xl:block text-gray-500 text-xs'>quizzes</span>
            
            </div>
            
            </div>
        </div>

        {/* Progress Bar with Play Button */}
        <div className="mb-3">
          <div className="flex items-center gap-3">
            {/* Play Button */}
            <button 
              onClick={handlePlayClick}
              className="button-color rounded-full hover:bg-orange-600 text-white w-8 h-8 text-xs font-medium transition-colors flex items-center justify-center flex-shrink-0"
            >
              <Play className="w-3 h-3" fill='currentColor'/>
            </button>
            
            {/* Progress Bar */}
            <div className="flex-1">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="button-color h-2 rounded-full transition-all duration-1000 ease-out"
                  style={{ 
                    width: isLoaded ? `${progress}%` : '0%'
                  }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                {collection.lastWatchedVideo ? (
                  <>
                    <span>{truncateText(collection.lastWatchedVideo.title, 30)}</span>
                    <span>{progressLabel}</span>
                  </>
                ) : (
                  <>
                    <span>No videos started yet</span>
                    <span>{progressLabel}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Last Activity */}
        <div className="text-xs text-gray-500">
          Last activity: {formatRelativeTime(collection.lastActivity)}
        </div>
      </div>

      {/* Click outside to close dropdown */}
      {openDropdown && (
        <div 
          className="fixed inset-0 z-0" 
          onClick={() => setOpenDropdown(false)}
        />
      )}

      {/* Click outside to close subject info tooltip */}
      {showSubjectInfo && (
        <div 
          className="fixed inset-0 z-10" 
          onClick={() => setShowSubjectInfo(false)}
        />
      )}

      {/* General Modal for Full Content */}
      <GeneralModal
        isOpen={showContentModal}
        onClose={() => setShowContentModal(false)}
        title={collection.title}
        description={collection.description}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Collection"
        description="Are you sure you want to delete this collection? This action cannot be undone."
        itemName={collection.title}
        variant="danger"
        confirmText="Delete"
        cancelText="Cancel"
      />
    </>
  );
}