'use client'

import { useState } from 'react';
import { Clock, Trash2, Plus, Check, GripVertical } from 'lucide-react';
import { Topic, VideoResource, UpdateTopicRequest } from '../types';
import ResourceCard from './ResourceCard';
import GeneralModal from '@/app/components/GeneralModal';
import DemoDisabled from '@/app/components/DemoDisabled';
import { DEMO_MODE, DEMO_TOOLTIPS } from '@/lib/demo';

interface TopicSectionProps {
  topic: Topic;
  topicColor: string;
  onTopicUpdate: (topicId: string, data: UpdateTopicRequest) => void;
  onTopicDelete: (topicId: string, topicName: string) => void;
  onTopicCompletionToggle: (topicId: string, completed: boolean) => void;
  onResourceAdd: (topicId: string) => void;
  onResourceToggleComplete: (topicId: string, resourceId: string, completed: boolean) => void;
  onResourceEdit: (topicId: string, resource: VideoResource) => void;
  onResourceDelete: (topicId: string, resourceId: string, resourceName: string) => void;
  isUpdating?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dragHandleProps?: any; // Props for drag handle (attributes & listeners from dnd-kit)
}

export default function TopicSection({
  topic,
  topicColor,
  onTopicUpdate,
  onTopicDelete,
  onTopicCompletionToggle,
  onResourceAdd,
  onResourceToggleComplete,
  onResourceEdit,
  onResourceDelete,
  isUpdating = false,
  dragHandleProps
}: TopicSectionProps) {
  // In the read-only demo the fields look editable, as in the app, but clicking only shows the tooltip.
  const editable = Boolean(topic.id) && !DEMO_MODE;
  const editHint = (hint: string) => (topic.id ? (DEMO_MODE ? DEMO_TOOLTIPS.readOnly : hint) : '');
  const [editingField, setEditingField] = useState<string | null>(null);
  const [tempName, setTempName] = useState(topic.name);
  const [tempOverview, setTempOverview] = useState(topic.overview);
  const [tempDuration, setTempDuration] = useState(topic.duration);
  const [showOverviewModal, setShowOverviewModal] = useState(false);

  // Calculate progress
  const completedResources = topic.resources.filter(r => r.completed).length;
  const totalResources = topic.resources.length;
  const resourceProgress = totalResources > 0 ? (completedResources / totalResources) * 100 : 0;

  const handleNameSave = () => {
    if (tempName.trim() !== '' && tempName !== topic.name && topic.id) {
      onTopicUpdate(topic.id, { name: tempName.trim() });
    } else {
      setTempName(topic.name);
    }
    setEditingField(null);
  };

  const handleOverviewSave = () => {
    if (tempOverview.trim() !== '' && tempOverview !== topic.overview && topic.id) {
      onTopicUpdate(topic.id, { overview: tempOverview.trim() });
    } else {
      setTempOverview(topic.overview);
    }
    setEditingField(null);
  };

  const handleDurationSave = () => {
    if (tempDuration.trim() !== '' && tempDuration !== topic.duration && topic.id) {
      onTopicUpdate(topic.id, { duration: tempDuration.trim() });
    } else {
      setTempDuration(topic.duration);
    }
    setEditingField(null);
  };

  const handleDelete = () => {
    if (topic.id) {
      onTopicDelete(topic.id, topic.name);
    }
  };

  const handleToggleCompletion = () => {
    if (topic.id) {
      onTopicCompletionToggle(topic.id, !topic.completed);
    }
  };

  const handleAddResource = () => {
    if (topic.id) {
      onResourceAdd(topic.id);
    }
  };

  return (
    <div className="mb-10 sm:mb-12 md:mb-16">
      {/* Topic Header */}
      <div className="mb-6 sm:mb-7 md:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 mb-3 sm:mb-2">
          <div className="flex items-center gap-2 sm:gap-3 flex-1">
            <div
              className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0 mt-1"
              style={{ backgroundColor: topicColor }}
            />

            <div className="flex items-center gap-3 flex-wrap flex-1">
              {/* Editable Topic Name */}
              {editingField === 'name' ? (
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onBlur={handleNameSave}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleNameSave();
                    if (e.key === 'Escape') {
                      setTempName(topic.name);
                      setEditingField(null);
                    }
                  }}
                  className="text-xl font-normal text-gray-600 font-serif border-b border-gray-400 hover:border-gray-500 bg-transparent px-2 py-1 focus:border-orange-500 outline-none"
                  autoFocus
                  disabled={isUpdating}
                />
              ) : (
                <h2
                  onClick={() => !isUpdating && editable && setEditingField('name')}
                  className={`text-xl  font-normal text-gray-600 font-serif ${
                    topic.id ? 'cursor-pointer hover:bg-stone-200/50 hover:p-3 px-2 py-1 rounded-2xl  transition-all duration-200' : ''
                  }`}
                  title={editHint('Click to edit')}
                >
                  {topic.name}
                </h2>
              )}

              {/* Duration Badge - Right alongside name */}
              {editingField === 'duration' ? (
                <input
                  type="text"
                  value={tempDuration}
                  onChange={(e) => setTempDuration(e.target.value)}
                  onBlur={handleDurationSave}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleDurationSave();
                    if (e.key === 'Escape') {
                      setTempDuration(topic.duration);
                      setEditingField(null);
                    }
                  }}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 border-b border-gray-400 bg-transparent focus:border-orange-500 outline-none text-[10px] sm:text-xs font-medium text-gray-700"
                  autoFocus
                  disabled={isUpdating}
                />
              ) : (
                <div
                  onClick={() => !isUpdating && editable && setEditingField('duration')}
                  className={`flex items-center gap-1.5 sm:gap-2 bg-stone-100 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full ${
                    topic.id ? 'cursor-pointer hover:bg-stone-200' : ''
                  }`}
                  title={editHint('Click to edit duration')}
                >
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" />
                  <span className="text-[10px] sm:text-xs font-medium text-gray-700">{topic.duration}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons on Far Right */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Drag Handle */}
            {topic.id && dragHandleProps && (
              <DemoDisabled side="bottom" align="end">
              <button
                {...(DEMO_MODE ? {} : dragHandleProps)}
                className="flex-shrink-0 p-2 bg-gray-100 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-all cursor-grab active:cursor-grabbing disabled:opacity-50"
                title="Drag to reorder"
                disabled={isUpdating}
              >
                <GripVertical className="w-4 h-4" />
              </button>
              </DemoDisabled>
            )}

            {/* Topic Completion Toggle */}
            {topic.id && (
              <DemoDisabled side="bottom" align="end">
              <button
                onClick={handleToggleCompletion}
                disabled={isUpdating}
                className={`flex-shrink-0 p-2 rounded-lg transition-all ${
                  topic.completed
                    ? 'bg-yellow-600 text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-600'
                }`}
                title={topic.completed ? 'Mark as incomplete' : 'Mark as complete'}
              >
                <Check className="w-4 h-4" />
              </button>
              </DemoDisabled>
            )}

            {/* Add Resource Button */}
            {topic.id && (
              <DemoDisabled side="bottom" align="end">
              <button
                onClick={handleAddResource}
                disabled={isUpdating}
                className="flex-shrink-0 p-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg transition-all disabled:opacity-50"
                title="Add resource"
              >
                <Plus className="w-4 h-4" />
              </button>
              </DemoDisabled>
            )}

            {/* Delete Button */}
            {topic.id && (
              <DemoDisabled side="bottom" align="end">
              <button
                onClick={handleDelete}
                disabled={isUpdating}
                className="flex-shrink-0 p-2 bg-gray-100 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-all disabled:opacity-50"
                title="Delete topic"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              </DemoDisabled>
            )}
          </div>
        </div>

        {/* Editable Topic Overview */}
        {editingField === 'overview' ? (
          <textarea
            value={tempOverview}
            onChange={(e) => setTempOverview(e.target.value)}
            onBlur={handleOverviewSave}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setTempOverview(topic.overview);
                setEditingField(null);
              }
            }}
            className="text-xs ml-6 sm:text-sm md:text-[0.95rem] text-[#67645c] w-full sm:w-[85%] md:w-[80%] lg:w-[70%] xl:w-[60%] border-b border-gray-400 bg-transparent px-2 py-1 focus:border-orange-500 outline-none resize-none"
            rows={2}
            autoFocus
            disabled={isUpdating}
          />
        ) : (
          <div className="ml-6">
            <p
              onClick={() => !isUpdating && editable && setEditingField('overview')}
              className={`text-xs sm:text-sm md:text-[0.95rem] text-[#67645c] w-full sm:w-[85%] md:w-[80%] lg:w-[70%] xl:w-[60%] line-clamp-3 ${
                topic.id ? 'cursor-pointer hover:bg-stone-200/50 hover:p-3 px-2 py-1 rounded-2xl transition-all duration-200' : ''
              }`}
              title={editHint('Click to edit')}
            >
              {topic.overview}
            </p>
            {topic.overview.length > 300 && (
              <button
                onClick={() => setShowOverviewModal(true)}
                className="text-xs sm:text-sm text-amber-600 hover:text-amber-700 font-medium mt-1 px-2 py-1 hover:underline"
              >
                see more
              </button>
            )}
          </div>
        )}

        {/* Progress Indicator */}
        {totalResources > 0 && (
          <div className="ml-6 mt-3 flex items-center gap-3">
            <div className="w-64">
              <div className="w-full h-2 bg-[#ebe9e5] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${resourceProgress}%`, backgroundColor: '#c6613f' }}
                />
              </div>
            </div>
            <span className="text-xs text-gray-600 font-medium">
              {completedResources}/{totalResources} resources
            </span>
            {topic.completed && (
              <span className="text-xs text-green-600 font-medium">
                ✓ Completed
              </span>
            )}
          </div>
        )}
      </div>

     

      {/* Resources Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {topic.resources.map((resource, resourceIndex) => (
          <ResourceCard
            key={resource.id || resourceIndex}
            resource={resource}
            topicColor={topicColor}
            onToggleComplete={(resourceId, completed) =>
              topic.id && onResourceToggleComplete(topic.id, resourceId, completed)
            }
            onEdit={(resource) => topic.id && onResourceEdit(topic.id, resource)}
            onDelete={(resourceId, resourceName) =>
              topic.id && onResourceDelete(topic.id, resourceId, resourceName)
            }
            isUpdating={isUpdating}
          />
        ))}
      </div>

      {/* Empty State */}
      {topic.resources.length === 0 && (
        <div className="text-center py-12 px-4 bg-stone-100/50 rounded-xl border-2 border-dashed border-gray-300">
          <p className="text-gray-500 text-sm">No resources yet. Add your first resource to get started!</p>
        </div>
      )}

      {/* Overview Modal */}
      <GeneralModal
        isOpen={showOverviewModal}
        onClose={() => setShowOverviewModal(false)}
        title={topic.name}
        description={topic.overview}
      />
    </div>
  );
}
