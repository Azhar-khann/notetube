import { Collection, Video, TimestampNote, CreateTimestampNoteRequest, UpdateTimestampNoteRequest, UpdateVideoProgressRequest, Message, GetMessagesInput, SendMessageInput } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Fetch collection metadata (no videos included)
export async function fetchCollection(collectionId: string): Promise<Collection> {
  const res = await fetch(`${baseUrl}/collections/${collectionId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch collection');
  }
  const data = await res.json();
  return data as Collection;
}

// Fetch single video details
export async function fetchVideo(collectionId: string, videoId: string): Promise<Video> {
  const res = await fetch(`${baseUrl}/videos/${videoId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch video');
  }
  const data = await res.json();
  return data as Video; 

}

// Update video watch progress
export async function updateVideoProgress(
  videoId: string,
  data: UpdateVideoProgressRequest
): Promise<void> {

  const res = await fetch(`${baseUrl}/videos/${videoId}/progress`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update progress');
  }
}

// Fetch timestamp notes for a video
export async function fetchTimestampNotes(videoId: string): Promise<TimestampNote[]> {
  const res = await fetch(`${baseUrl}/videos/${videoId}/timestamp-notes`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch timestamp notes');
  }
  const data = await res.json();
  return data as TimestampNote[];
}

// Create a new timestamp note
export async function createTimestampNote(data: CreateTimestampNoteRequest): Promise<TimestampNote> {
  const res = await fetch(`${baseUrl}/videos/${data.videoId}/timestamp-notes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to create note');
  }
  const result = await res.json();
  return result as TimestampNote;
}

// Update a timestamp note
export async function updateTimestampNote(noteId: string, data: UpdateTimestampNoteRequest): Promise<void> {
  const res = await fetch(`${baseUrl}/timestamp-notes/${noteId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update note');
  }
}

// Delete a timestamp note
export async function deleteTimestampNote(noteId: string): Promise<void> {
  const res = await fetch(`${baseUrl}/timestamp-notes/${noteId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete note');
  }
}


// Fetch chat messages for a video
export async function fetchMessages({videoId, messageId}: GetMessagesInput): Promise<Message[]> {
  console.log("Fetching messages for videoId:", videoId, "after messageId:", messageId);
  const response = await fetch(`${baseUrl}/videos/${videoId}/messages?lastId=${messageId}`, {
    headers: {
      'Content-Type': 'application/json',
    }
  });
  if (!response.ok) {
    const errorResponse = await response.json();
    throw new Error(errorResponse.error);
  }
  console.log("Fetched messages response:", response);
  const messages: Message[] = await response.json();
  return messages;
}

// Send a new chat message
export const sendMessage = async({videoId, message, isUserMessage}: SendMessageInput) => {
  const response = await fetch(`${baseUrl}/videos/${videoId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "text/event-stream",
    },
    body: JSON.stringify({ message, isUserMessage}),
  });
  
  if (!response.body) {
    throw new Error("No response body found.");
  }
  
  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Sorry please try again')
  };
  
  return { reader, tempId: Date.now() };
}