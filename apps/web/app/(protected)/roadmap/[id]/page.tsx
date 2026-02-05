'use client'

import { useState } from 'react';
import { CheckCircle, TrendingUp, GraduationCap, ChevronLeft, Plus, Check, X } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchRoadmap,
  updateTopic,
  deleteTopic,
  toggleTopicCompletion,
  addTopic,
  addResource,
  updateResource,
  deleteResource,
  toggleResourceCompletion,
  reorderTopic,
  updateRoadmap
} from './apiCalls';
import { Roadmap, VideoResource, UpdateTopicRequest, AddTopicRequest, AddResourceRequest, UpdateResourceRequest, UpdateRoadmapRequest } from './types';
import { useParams } from 'next/navigation';
import { useToast } from '@/app/external/hooks/use-toast';
import Link from 'next/link';
import { useAuth } from '@clerk/nextjs';
import RoadmapProgressDashboard from './components/RoadmapProgressDashboard';
import SortableTopicSection from './components/SortableTopicSection';
import AddTopicModal from './components/AddTopicModal';
import AddResourceModal from './components/AddResourceModal';
import EditResourceModal from './components/EditResourceModal';
import AlertDialog from '@/app/components/AlertDialog';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

export default function RoadmapPage() {
  const { id } = useParams();
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Modal states
  const [addTopicModal, setAddTopicModal] = useState({ isOpen: false });
  const [addResourceModal, setAddResourceModal] = useState<{ isOpen: boolean; topicId: string; topicName: string }>({
    isOpen: false,
    topicId: '',
    topicName: ''
  });
  const [editResourceModal, setEditResourceModal] = useState<{ isOpen: boolean; resource: VideoResource | null; topicId: string }>({
    isOpen: false,
    resource: null,
    topicId: ''
  });
  const [deleteResourceDialog, setDeleteResourceDialog] = useState<{ isOpen: boolean; topicId: string; resourceId: string; resourceName: string }>({
    isOpen: false,
    topicId: '',
    resourceId: '',
    resourceName: ''
  });
  const [deleteTopicDialog, setDeleteTopicDialog] = useState<{ isOpen: boolean; topicId: string; topicName: string; resourceCount: number }>({
    isOpen: false,
    topicId: '',
    topicName: '',
    resourceCount: 0
  });

  // Drag and drop state
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  // Edit roadmap title state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');

  // Configure drag sensors - require 5px movement to start drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  // Fetch roadmap data
  const { data, isLoading, error } = useQuery<Roadmap>({
    queryKey: ['roadmap', id],
    queryFn: async () => {
      const token = await getToken();
      return fetchRoadmap(token || '', id as string);
    },
    enabled: !!id,
  });

  // Roadmap Mutations
  const updateRoadmapMutation = useMutation({
    mutationFn: async (updateData: UpdateRoadmapRequest) => {
      const token = await getToken();
      return updateRoadmap(token || '', id as string, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Roadmap updated successfully." });
      setIsEditingTitle(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  // Topic Mutations
  const updateTopicMutation = useMutation({
    mutationFn: async ({ topicId, data: updateData }: { topicId: string; data: UpdateTopicRequest }) => {
      const token = await getToken();
      return updateTopic(token || '', id as string, topicId, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Topic updated successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const deleteTopicMutation = useMutation({
    mutationFn: async (topicId: string) => {
      const token = await getToken();
      return deleteTopic(token || '', id as string, topicId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Topic deleted successfully." });
      setDeleteTopicDialog({ isOpen: false, topicId: '', topicName: '', resourceCount: 0 });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const toggleTopicCompletionMutation = useMutation({
    mutationFn: async ({ topicId, completed }: { topicId: string; completed: boolean }) => {
      const token = await getToken();
      return toggleTopicCompletion(token || '', id as string, topicId, { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Topic completion updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const addTopicMutation = useMutation({
    mutationFn: async (data: AddTopicRequest) => {
      const token = await getToken();
      return addTopic(token || '', id as string, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Topic added successfully." });
      setAddTopicModal({ isOpen: false });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  // Resource Mutations
  const addResourceMutation = useMutation({
    mutationFn: async ({ topicId, data: resourceData }: { topicId: string; data: AddResourceRequest }) => {
      const token = await getToken();
      return addResource(token || '', id as string, topicId, resourceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Resource added successfully." });
      setAddResourceModal({ isOpen: false, topicId: '', topicName: '' });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const updateResourceMutation = useMutation({
    mutationFn: async ({ topicId, resourceId, data: updateData }: { topicId: string; resourceId: string; data: UpdateResourceRequest }) => {
      const token = await getToken();
      return updateResource(token || '', id as string, topicId, resourceId, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Resource updated successfully." });
      setEditResourceModal({ isOpen: false, resource: null, topicId: '' });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const deleteResourceMutation = useMutation({
    mutationFn: async ({ topicId, resourceId }: { topicId: string; resourceId: string }) => {
      const token = await getToken();
      return deleteResource(token || '', id as string, topicId, resourceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
      toast({ title: "Success", description: "Resource deleted successfully." });
      setDeleteResourceDialog({ isOpen: false, topicId: '', resourceId: '', resourceName: '' });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const toggleResourceCompletionMutation = useMutation({
    mutationFn: async ({ topicId, resourceId, completed }: { topicId: string; resourceId: string; completed: boolean }) => {
      const token = await getToken();
      return toggleResourceCompletion(token || '', id as string, topicId, resourceId, { completed });
    },
    onMutate: async ({ topicId, resourceId, completed }) => {
      await queryClient.cancelQueries({ queryKey: ['roadmap', id] });
      const previousRoadmap = queryClient.getQueryData(['roadmap', id]);

      // Optimistically update UI
      queryClient.setQueryData(['roadmap', id], (old: Roadmap | undefined) => {
        if (!old) return old;
        return {
          ...old,
          topics: old.topics.map(topic => {
            if (topic.id === topicId) {
              return {
                ...topic,
                resources: topic.resources.map(resource => {
                  if (resource.id === resourceId) {
                    return {
                      ...resource,
                      completed,
                      completedAt: completed ? new Date().toISOString() : undefined
                    };
                  }
                  return resource;
                })
              };
            }
            return topic;
          })
        };
      });

      return { previousRoadmap };
    },
    onError: (err, variables, context) => {
      if (context?.previousRoadmap) {
        queryClient.setQueryData(['roadmap', id], context.previousRoadmap);
      }
      toast({ title: "Error", description: "Failed to update completion status", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
    }
  });

  const reorderTopicMutation = useMutation({
    mutationFn: async ({ topicId, position }: { topicId: string; position: number }) => {
      const token = await getToken();
      return reorderTopic(token || '', id as string, topicId, position);
    },
    onMutate: async ({ topicId, position }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['roadmap', id] });

      // Snapshot previous value
      const previousRoadmap = queryClient.getQueryData(['roadmap', id]);

      // Optimistically update topics order
      queryClient.setQueryData(['roadmap', id], (old: Roadmap | undefined) => {
        if (!old) return old;

        const oldIndex = old.topics.findIndex(t => t.id === topicId);
        if (oldIndex === -1) return old;

        const newTopics = [...old.topics];
        const [movedTopic] = newTopics.splice(oldIndex, 1);
        newTopics.splice(position, 0, movedTopic);

        return {
          ...old,
          topics: newTopics
        };
      });

      return { previousRoadmap };
    },
    onError: (err, variables, context) => {
      if (context?.previousRoadmap) {
        queryClient.setQueryData(['roadmap', id], context.previousRoadmap);
      }
      toast({
        title: "Error",
        description: "Failed to reorder topic",
        variant: "destructive"
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap', id] });
    }
  });

  // Drag handlers
  const handleDragStart = (event: DragStartEvent) => {
    setActiveTopicId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTopicId(null);

    if (!over || active.id === over.id || !data?.topics) {
      return;
    }

    const oldIndex = data.topics.findIndex(t => t.id === active.id);
    const newIndex = data.topics.findIndex(t => t.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Call API to reorder the topic to the new position
    reorderTopicMutation.mutate({
      topicId: active.id as string,
      position: newIndex
    });
  };

  const handleDragCancel = () => {
    setActiveTopicId(null);
  };

  // Title editing handlers
  const handleStartEditingTitle = () => {
    setEditedTitle(data?.title || '');
    setIsEditingTitle(true);
  };

  const handleSaveTitle = () => {
    if (editedTitle.trim() && editedTitle !== data?.title) {
      updateRoadmapMutation.mutate({ title: editedTitle.trim() });
    } else {
      setIsEditingTitle(false);
    }
  };

  const handleCancelEditTitle = () => {
    setIsEditingTitle(false);
    setEditedTitle('');
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveTitle();
    } else if (e.key === 'Escape') {
      handleCancelEditTitle();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 mb-2">Roadmap not found</h2>
          <p className="text-sm sm:text-base text-gray-500">The roadmap you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </div>
    );
  }

  const topicColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
    '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
    '#0EA5E9', '#EAB308', '#D946EF', '#84CC16',
  ];

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 sm:pr-6 sm:pl-8 py-6 sm:py-8 md:py-12 ">
        <div className="max-w-7xl mx-auto">
          
          {/* Back Button */}
          <div className='flex ml-8'>
            <Link
            href="/roadmap"
            className="flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Back</span>
            </Link>
          </div>

          {/* Roadmap Title - Centered */}
          <div className="text-center mb-8 sm:mb-10 md:mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-gray-100 text-gray-600 rounded-full text-xs sm:text-sm font-medium mb-3 sm:mb-4">
              Learning Roadmap
            </div>

            {isEditingTitle ? (
              <div className="flex items-center justify-center gap-2 mb-4 sm:mb-5 md:mb-6 px-4">
                <input
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  onKeyDown={handleTitleKeyDown}
                  className="text-2xl sm:text-3xl text-gray-600 font-serif font-light text-center border-b-2 border-orange-500 focus:outline-none bg-transparent max-w-2xl"
                  autoFocus
                  disabled={updateRoadmapMutation.isPending}
                />
                <button
                  onClick={handleSaveTitle}
                  disabled={updateRoadmapMutation.isPending}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Save"
                >
                  <Check className="w-5 h-5" />
                </button>
                <button
                  onClick={handleCancelEditTitle}
                  disabled={updateRoadmapMutation.isPending}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Cancel"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex justify-center">
                <h1
                  onClick={handleStartEditingTitle}
                  className="text-2xl sm:text-3xl text-gray-600 font-serif font-light mb-4 sm:mb-5 md:mb-6 px-2 py-1 cursor-pointer hover:bg-stone-200/50 hover:p-3 rounded-2xl transition-all duration-200"
                  title="Click to edit"
                >
                  {data.title}
                </h1>
              </div>
            )}

            <div className="w-16 sm:w-20 md:w-24 mt-2 sm:mt-3 h-0.5 sm:h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full"></div>
          </div>

          {/* Progress Dashboard */}
          <RoadmapProgressDashboard roadmap={data} />

          {/* Overview */}
          <div className="max-w-4xl mx-auto mb-8 sm:mb-10 md:mb-12">
            <div className="p-4 sm:p-6 md:p-8">
              <h2 className="text-lg sm:text-xl font-normal font-serif text-gray-600 mb-3 sm:mb-4">Overview</h2>
              <p className="text-sm sm:text-base md:text-[1rem] text-gray-600 leading-relaxed">
                {data.overview}
              </p>
            </div>
          </div>

          {/* What You'll Learn - 2 Column Grid */}
          <div className="mb-10 sm:mb-12 md:mb-16 w-full lg:w-[85%] xl:w-[70%]">
            <div className="p-4 sm:p-6 md:p-8">
              <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-7 md:mb-8">
                <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-gray-500" strokeWidth={2} />
                <h3 className="text-xl  font-normal text-gray-600 font-serif">What You&apos;ll Learn</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 sm:gap-x-6">
                {data.learningOutcomes.map((outcome, index) => (
                  <div key={index} className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 rounded-lg hover:bg-stone-200/50 transition-colors">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" strokeWidth={2.5} />
                    </div>
                    <span className="text-[14px]  text-gray-700 leading-relaxed">{outcome}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Skills You'll Gain */}
          <div className="mb-10 sm:mb-12 md:mb-16 w-full lg:w-[85%] xl:w-[75%]">
            <div className="p-4 sm:p-6 md:p-8">
              <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-7 md:mb-8">
                <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-gray-500" strokeWidth={2} />
                <h3 className="text-xl  font-normal font-serif text-gray-600">Skills You&apos;ll Gain</h3>
              </div>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {data.skills.map((skill, index) => (
                  <div
                    key={index}
                    className="px-3 py-1.5 sm:px-4 sm:py-2 bg-[#f6f6f1] text-gray-700 rounded-full text-[12px] font-medium border border-gray-200 hover:bg-stone-200/75 transition-colors"
                  >
                    {skill}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Prerequisites - 2 Column Grid */}
          <div className="mb-12 sm:mb-16 md:mb-20 w-full lg:w-[85%] xl:w-[75%]">
            <div className="p-4 sm:p-6 md:p-8">
              <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-7 md:mb-8">
                <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-gray-500" strokeWidth={2} />
                <h3 className="text-xl  font-normal font-serif text-gray-600">Prerequisites</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1 sm:gap-2">
                {data.prerequisites.map((prereq, index) => (
                  <div key={index} className="flex hover:bg-stone-200/50 items-start gap-2 sm:gap-3 p-2 rounded-lg transition-colors">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-500 rounded-full mt-2 flex-shrink-0" />
                    <span className="text-[14px] text-gray-700 leading-relaxed">{prereq}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Topics & Videos */}
          <div className="space-y-16 sm:space-y-20 md:space-y-28">
            <div className="text-center mb-12 sm:mb-16 md:mb-20">
              <h2 className="text-2xl sm:text-3xl md:text-[2.5rem] font-light text-gray-600 px-4 mb-4">
              Learning Path
              </h2>
              <p className="text-gray-600 text-sm max-w-[34rem] mx-auto sm:text-base  mb-6">
              AI-designed path with curated resources. Personalize, track, and master your learning journey.
              </p>
              <div className="w-16 sm:w-20 md:w-24 mt-2 sm:mt-3 h-0.5 sm:h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full mb-6"></div>
              <button
              onClick={() => setAddTopicModal({ isOpen: true })}
              className="flex items-center gap-1 px-4 py-2 button-color text-white rounded-full text-sm font-medium hover:bg-orange-700 transition-colors mx-auto"
              title="Add new topic"
              >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Topic</span>
              </button>
            </div>

            {/* DnD Context */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <SortableContext
                items={data.topics.map(t => t.id || '').filter(Boolean)}
                strategy={verticalListSortingStrategy}
              >
                {data.topics.map((topic, topicIndex) => {
                  // Assign color based on current position
                  const topicColor = topicColors[topicIndex % topicColors.length];

                  return (
                    <SortableTopicSection
                      key={topic.id || topicIndex}
                      topic={topic}
                      topicColor={topicColor}
                      onTopicUpdate={(topicId: string, updateData: UpdateTopicRequest) => {
                        updateTopicMutation.mutate({ topicId, data: updateData });
                      }}
                      onTopicDelete={(topicId: string, topicName: string) => {
                        setDeleteTopicDialog({
                          isOpen: true,
                          topicId,
                          topicName,
                          resourceCount: topic.resources.length
                        });
                      }}
                      onTopicCompletionToggle={(topicId: string, completed: boolean) => {
                        toggleTopicCompletionMutation.mutate({ topicId, completed });
                      }}
                      onResourceAdd={(topicId: string) => {
                        setAddResourceModal({
                          isOpen: true,
                          topicId,
                          topicName: topic.name
                        });
                      }}
                      onResourceToggleComplete={(topicId: string, resourceId: string, completed: boolean) => {
                        toggleResourceCompletionMutation.mutate({ topicId, resourceId, completed });
                      }}
                      onResourceEdit={(topicId: string, resource: VideoResource) => {
                        setEditResourceModal({
                          isOpen: true,
                          resource,
                          topicId
                        });
                      }}
                      onResourceDelete={(topicId: string, resourceId: string, resourceName: string) => {
                        setDeleteResourceDialog({
                          isOpen: true,
                          topicId,
                          resourceId,
                          resourceName
                        });
                      }}
                      isUpdating={
                        updateTopicMutation.isPending ||
                        deleteTopicMutation.isPending ||
                        toggleTopicCompletionMutation.isPending ||
                        toggleResourceCompletionMutation.isPending ||
                        reorderTopicMutation.isPending
                      }
                      isDragging={activeTopicId === topic.id}
                    />
                  );
                })}
              </SortableContext>

              {/* Drag Overlay */}
              <DragOverlay>
                {activeTopicId ? (
                  <div className="bg-white/90 backdrop-blur-sm rounded-xl shadow-2xl p-6 border-2 border-orange-500">
                    <div className="text-lg font-medium text-gray-700">
                      {data.topics.find(t => t.id === activeTopicId)?.name}
                    </div>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>


        </div>
      </div>

      {/* Modals & Dialogs */}
      <AddTopicModal
        isOpen={addTopicModal.isOpen}
        onClose={() => setAddTopicModal({ isOpen: false })}
        onSubmit={(data) => addTopicMutation.mutate(data)}
        isSubmitting={addTopicMutation.isPending}
      />

      <AddResourceModal
        isOpen={addResourceModal.isOpen}
        onClose={() => setAddResourceModal({ isOpen: false, topicId: '', topicName: '' })}
        topicName={addResourceModal.topicName}
        onSubmit={(data) => {
          addResourceMutation.mutate({ topicId: addResourceModal.topicId, data });
        }}
        isSubmitting={addResourceMutation.isPending}
      />

      {editResourceModal.resource && (
        <EditResourceModal
          isOpen={editResourceModal.isOpen}
          onClose={() => setEditResourceModal({ isOpen: false, resource: null, topicId: '' })}
          resource={editResourceModal.resource}
          onSubmit={(data) => {
            if (editResourceModal.resource?.id) {
              updateResourceMutation.mutate({
                topicId: editResourceModal.topicId,
                resourceId: editResourceModal.resource.id,
                data
              });
            }
          }}
          isSubmitting={updateResourceMutation.isPending}
        />
      )}

      <AlertDialog
        isOpen={deleteResourceDialog.isOpen}
        onClose={() => setDeleteResourceDialog({ isOpen: false, topicId: '', resourceId: '', resourceName: '' })}
        onConfirm={() => {
          deleteResourceMutation.mutate({
            topicId: deleteResourceDialog.topicId,
            resourceId: deleteResourceDialog.resourceId
          });
        }}
        title="Delete Resource"
        description="Are you sure you want to delete this resource? This action cannot be undone."
        itemName={deleteResourceDialog.resourceName}
        variant="danger"
        confirmText="Delete Resource"
      />

      <AlertDialog
        isOpen={deleteTopicDialog.isOpen}
        onClose={() => setDeleteTopicDialog({ isOpen: false, topicId: '', topicName: '', resourceCount: 0 })}
        onConfirm={() => {
          deleteTopicMutation.mutate(deleteTopicDialog.topicId);
        }}
        title="Delete Topic"
        description={`This will delete the entire topic "${deleteTopicDialog.topicName}" and all its ${deleteTopicDialog.resourceCount} resource(s). This action cannot be undone.`}
        itemName={deleteTopicDialog.topicName}
        variant="danger"
        confirmText="Delete Topic"
      />
    </div>
  );
}