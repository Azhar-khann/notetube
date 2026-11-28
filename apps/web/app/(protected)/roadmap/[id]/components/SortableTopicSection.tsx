'use client'

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import TopicSection from './TopicSection';
import { Topic, VideoResource, UpdateTopicRequest } from '../types';

interface SortableTopicSectionProps {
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
  isDragging?: boolean;
}

export default function SortableTopicSection({
  topic,
  isDragging,
  ...props
}: SortableTopicSectionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: topic.id || '',
    disabled: !topic.id || props.isUpdating
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (!topic.id) {
    // If topic has no ID, render without drag capability
    return <TopicSection topic={topic} {...props} />;
  }

  // Combine attributes and listeners for the drag handle
  const dragHandleProps = {
    ...attributes,
    ...listeners,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TopicSection topic={topic} {...props} dragHandleProps={dragHandleProps} />
    </div>
  );
}
