import type { Collection } from "../../types";

export type { Collection };


export interface Chapter {
  timestamp: number; // in seconds
  title: string;
  description: string;
  duration: number; // in seconds
}

export interface Topic {
  title: string;
  description: string;
  chapters: Chapter[];
}

export interface Video {
  id: string;
  title: string;
  description: string;
  duration: number; // in seconds
  youtubeId: string;
  completed: boolean;
  watchProgress: number; // in seconds
  topics: Topic[];
  status: 'unprocessed' | 'processing' | 'processed';
}


export interface TimestampNote {
  id: string;
  timestamp: number; // in seconds
  note: string;
  createdAt: string;
  videoId: string;
}

export interface CreateTimestampNoteRequest {
  videoId: string;
  timestamp: number; // in seconds
  note: string;
}

export interface UpdateTimestampNoteRequest {
  note: string;
}

export interface UpdateVideoProgressRequest {
  progress: number; // in seconds
}

// Chat message types
export interface Message {
  id: string;
  isUserMessage: boolean;
  message: string;
}

export interface GetMessagesInput {
  videoId: string;
  messageId?: string | null;
}

export interface SendMessageInput {
  videoId: string;
  message: string;
  isUserMessage: boolean;
}