import type { Collection } from "../../types";

export type { Collection };

// Video list item (used in sidebar/navigation - without keyPoints)
export interface Video {
  id: string;
  title: string;
  description: string;
  duration: number; // in seconds
  youtubeId: string;
  completed: boolean;
  watchProgress: number; // in seconds
  processed: boolean; // whether AI has processed the video
}



// Response from GET /collection/:id/videos
export interface CollectionVideosResponse {
  videos: Video[];
}