export interface VideoResource {
  id?: string;
  name: string;
  overview: string;
  link: string;
  rating: number;
  totalduration: string;
  channel: string;
  type: 'video' | 'playlist';
  completed?: boolean;
  completedAt?: string;
}

export interface Topic {
  id?: string;
  name: string;
  overview: string;
  duration: string; 
  resources: VideoResource[];
  completed?: boolean;
  completedAt?: string;
}

export interface Roadmap {
  id: string;
  title: string;
  overview: string;
  prerequisites: string[];
  learningOutcomes: string[];
  skills: string[];
  topics: Topic[];
  createdAt: string;
  totalTopics?: number;
  completedTopics?: number;
  totalResources?: number;
  completedResources?: number;
  progressPercentage?: number;
}

// API Request Types
export interface UpdateTopicRequest {
  name?: string;
  overview?: string;
  duration?: string;
}

export interface AddTopicRequest {
  name: string;
  overview: string;
  duration: string;
}

export interface AddResourceRequest {
  name: string;
  overview: string;
  link: string;
  rating: number;
  totalduration: string;
  type: 'video' | 'playlist';
}

export interface UpdateResourceRequest {
  name?: string;
  overview?: string;
  link?: string;
  rating?: number;
  totalduration?: string;
  channel?: string;
  type?: 'video' | 'playlist';
}

export interface ToggleResourceCompletionRequest {
  completed: boolean;
}

export interface ToggleTopicCompletionRequest {
  completed: boolean;
}

export interface ReorderTopicRequest {
  position: number;
}

export interface UpdateRoadmapRequest {
  title?: string;
}