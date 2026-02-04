import { z } from 'zod';

// Zod schemas for request validation
export const createTimestampNoteSchema = z.object({
  timestamp: z.number().int().min(0, 'Timestamp must be a non-negative integer'),
  note: z.string().min(1, 'Note cannot be empty').max(5000, 'Note must be less than 5000 characters'),
});

export const updateTimestampNoteSchema = z.object({
  note: z.string().min(1, 'Note cannot be empty').max(5000, 'Note must be less than 5000 characters'),
});

// TypeScript types inferred from Zod schemas
export type CreateTimestampNoteRequest = z.infer<typeof createTimestampNoteSchema>;
export type UpdateTimestampNoteRequest = z.infer<typeof updateTimestampNoteSchema>;

// Response interfaces
export interface TimestampNoteResponse {
  id: string;
  videoId: string;
  timestamp: number;
  note: string;
  createdAt: string;
}
