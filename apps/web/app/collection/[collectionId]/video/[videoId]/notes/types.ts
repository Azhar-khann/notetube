export interface Note {
  id: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: any; // Tiptap JSON content
  contentHtml?: string; // Optional rendered HTML
  createdAt: string;
  updatedAt: string;
}

export interface NotesResponse {
  note: Note | null;
  videoId: string;
  youtubeVideoId: string;
}

export interface SaveNotesRequest {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: any;
  contentHtml?: string;
}

export interface SaveNotesResponse {
  note: Note;
  message: string;
}