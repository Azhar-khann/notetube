import { z } from 'zod';

// ===========================
// Core Note Types
// ===========================

export interface Note {
  id: string;
  content: any;
  contentHtml?: string;
  createdAt: string;
  updatedAt: string;
}

// ===========================
// Response Types
// ===========================

export interface NotesResponse {
  note: Note | null;
  videoId: string;
  youtubeVideoId: string;
}

export interface SaveNotesResponse {
  note: Note;
  message: string;
}

// ===========================
// Request Validation Schemas
// ===========================

export const saveNotesSchema = z.object({
  content: z.any().nullable(),
  contentHtml: z.string().optional()
});

export type SaveNotesRequest = z.infer<typeof saveNotesSchema>;

// ===========================
// Database Types
// ===========================

export interface VideoData {
  id: string;
  youtube_video_id: string;
}
