export interface Reading {
  id: number;
  title: string;
  url: string;
  source: string;
  readMinutes?: number;
  excerpt: string;
  tags?: string[];
  completed?: boolean;
  sourceAuthority?: 'high' | 'medium' | 'unknown';
  authorCredentials?: string;
  learningOutcomes?: string[];
}

export interface ReadingTopic {
  topic: string;
  description: string; // Now required - AI will always generate this
  readings: Reading[];
}

export interface ReadingsResponse {
  readings: ReadingTopic[];
}

export interface UpdateReadingStatusRequest {
  readingId: number;
  completed: boolean;
}