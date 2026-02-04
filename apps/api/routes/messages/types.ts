import { z } from 'zod';

// Zod validation schemas
export const sendMessageSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(2000, 'Message too long'),
  isUserMessage: z.boolean()
});

export const getMessagesQuerySchema = z
  .object({
    lastId: z.string().optional()
  })
  .transform((data) => {
    // Handle frontend passing "undefined", "null", empty string, or truly undefined
    const lastId = data.lastId;
    if (!lastId || lastId === 'undefined' || lastId === 'null') {
      return { lastId: undefined };
    }
    // Validate it's a UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(lastId)) {
      throw new Error('lastId must be a valid UUID');
    }
    return { lastId };
  });

// Frontend-facing interface (update frontend_types.ts to use id: string)
export interface Message {
  id: string;  // UUID
  isUserMessage: boolean;
  message: string;
}

// Internal database row (extended)
export interface MessageRow extends Message {
  videoId: string;
  createdAt: Date;
}

// Type inference from schemas
export type SendMessageRequest = z.infer<typeof sendMessageSchema>;
export type GetMessagesQuery = z.infer<typeof getMessagesQuerySchema>;
