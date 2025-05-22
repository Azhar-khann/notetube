import { Difficulty, quiz, QuestionAnswers} from "@/app/dashboard/[collectionId]/video/[videoId]/quiz/types";


const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Store the getToken function for use in API calls
let getAuthToken: () => Promise<string | null>;

// Initialize the auth token getter
export function initializeAuth(tokenGetter: () => Promise<string | null>) {
    getAuthToken = tokenGetter;
}




//user
export async function fetchUser(){
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/user`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorData = await response.json();  
		throw new Error(errorData.message ); 
    }
	const user = await response.json()  
	return user
}






// collection API's
export interface collectionDetail {
	id: string;
	title: string;
	description: string;
	created_at: string;
    videocount: number;
    quiz: {totalScore: number, totalQuestions: number, totalSubmittedQuizzes:number, totalQuestionsSubmitted:number}
    collectionNotes: string
    pinned: boolean
}
export const fetchCollection = async (collectionId:string): Promise<collectionDetail> => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error );
    } 
	return response.json();
}


export interface collection {
	id: string;
	title: string;
	description: string;
	created_at: string;
    videocount: number;
    pinned: boolean;
}
export const fetchCollections = async (): Promise<collection[]> => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error );
    }
	return response.json();
};


export interface PaginatedCollectionsResponse {
    collections: collection[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
}
  
export const fetchPaginatedCollections = async (page: number = 1,limit: number = 12,searchTerm: string = '',sortBy: string = 'recent'): Promise<PaginatedCollectionsResponse> => {
    const token = await getAuthToken();
    let url = `${baseUrl}/collections/paginated?page=${page}&limit=${limit}`;
    
    if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
    if (sortBy) url += `&sort=${sortBy}`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch collections');
    }
    
    return response.json();
};
  
  
interface UpdatecollectionInput {
    collectionId: string;
    title: string;
    description: string;
    pinned: boolean;
}
  
export const updateCollection = async ({ collectionId, title, description, pinned }: UpdatecollectionInput) => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, description, pinned }),
    });
    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }
    return response.json();
};

interface PinCollectionInput {
    collectionId: string;
    pinned: boolean;
}
  
export const pinCollection = async ({ collectionId, pinned }: PinCollectionInput): Promise<collection> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/pin`, {
        method: 'PATCH',
        headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ pinned }),
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return response.json();
};


interface DeletecollectionInput {
	collectionId: string;
}
export const deleteCollection = async ({ collectionId }: DeletecollectionInput) => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}`, {
        method: 'DELETE',
        headers: {'Authorization': `Bearer ${token}`}
	});
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    } 
	return response.json();
};


interface CreatecollectionInput {
	title: string;
	description: string;
}
export const createCollection = async ({ title, description }: CreatecollectionInput) => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, description })
	});
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    }
	return response.json();
};


// Fetch collection notes
export const fetchCollectionNotes = async (collectionId: string) => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/notes`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch notes');
    }
    
    return response.json();
};
  
// Save collection notes   
export const saveNotes = async ({ collectionId, notes }: { collectionId: string, notes: string }) => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/notes`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ notes })
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save notes');
    }

    return response.json();
};
  





// Learning Goals types
export interface Step {
    id: string;
    text: string;
    completed: boolean;
}
  
export interface Goal {
id?: string;
title: string;
description: string;
steps: Step[];
targetDate?: string;
createdAt?: string;
updatedAt?: string;
pinned: boolean
}
  
// Fetch all goals for the current user
export const fetchGoals = async (page: number = 1): Promise<{goals:Goal[],  hasMore: boolean}> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/goals?page=${page}`, {
      headers: {'Authorization': `Bearer ${token}`}
    });
  
    if (!response.ok) {
      const errorResponse = await response.json();
      throw new Error(errorResponse.error);
    }
  
    return response.json();
};


export const fetchGoal = async (goalId: string): Promise<Goal> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/goals/${goalId}`, {
        headers: {'Authorization': `Bearer ${token}`}
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return response.json();
};

// Create a new goal
interface CreateGoalInput {
title: string;
description: string;
steps: Step[];
targetDate?: string;
}

export const createGoal = async (goalData: CreateGoalInput): Promise<Goal> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/goals`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(goalData),
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return response.json();
};

// Update an existing goal
interface UpdateGoalInput {
goalId: string;
title?: string;
description?: string;
steps?: Step[];
targetDate?: string;
}

export const updateGoal = async (goalData: UpdateGoalInput): Promise<Goal> => {
    const token = await getAuthToken();
    const { goalId, ...updatedData } = goalData;

    const response = await fetch(`${baseUrl}/goals/${goalId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updatedData),
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return response.json();
};


interface PinGoalInput {
    goalId: string;
    pinned: boolean;
}
  
export const pinGoal = async ({ goalId, pinned }: PinGoalInput): Promise<Goal> => {
const token = await getAuthToken();
const response = await fetch(`${baseUrl}/goals/${goalId}/pin`, {
    method: 'PUT',
    headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ pinned }),
});

if (!response.ok) {
    const errorResponse = await response.json();
    throw new Error(errorResponse.error);
}

return response.json();
};

// Update just the steps of a goal (for toggling completion)
interface UpdateGoalStepsInput {
goalId: string;
steps: Step[];
}

export const updateGoalSteps = async ({ goalId, steps }: UpdateGoalStepsInput): Promise<Goal> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/goals/${goalId}/steps`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ steps }),
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return response.json();
};

// Delete a goal
interface DeleteGoalInput {
goalId: string;
}
export const deleteGoal = async ({ goalId }: DeleteGoalInput): Promise<void> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/goals/${goalId}`, {
        method: 'DELETE',
        headers: {'Authorization': `Bearer ${token}`}
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return;
};










// video API's
export interface VideoWithDuration {
	id: string;
	title: string;
	description: string;
	created_at: string;
    pinned: boolean
    durationMinutes: number
}
export const fetchVideo = async ( collectionId: string, videoId: string): Promise<VideoWithDuration> => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse  );
    } 
	return response.json();
};


export interface Video {
	id: string;
	title: string;
	description: string;
	created_at: string;
    pinned: boolean;
    videoDurationInMinutes: number
}
export const fetchVideos = async (collectionId: string): Promise<Video[]> => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorResponse  = await response.json();
		throw new Error(errorResponse.error );
    } 
	return response.json();
};

export interface pinnedVideo {
    id: string;
    title: string;
    description: string;
    created_at: string;
    pinned: boolean
    videoDurationInMinutes: number
    quizSubmitted:boolean
}

export interface PaginatedVideosResponse {
  pinnedVideo: pinnedVideo | null;
  videos: Video[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export const fetchPaginatedVideos = async (collectionId: string,page: number = 1,limit: number = 8,searchTerm: string = '',sortBy: string = 'recent'): Promise<PaginatedVideosResponse> => {
    const token = await getAuthToken();
    let url = `${baseUrl}/collections/${collectionId}/videos/paginated?page=${page}&limit=${limit}`;
    
    if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
    if (sortBy) url += `&sort=${sortBy}`;
    
    const response = await fetch(url, {
        headers: {
        'Authorization': `Bearer ${token}`
        }
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch videos');
    }
    
    return response.json();
};


interface LearningActivity {
    created_at: string;
}
  
export const fetchLearningActivity = async (): Promise<LearningActivity[]> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/user/videoDates`, {
        headers: {'Authorization': `Bearer ${token}`}
    });

    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }

    return response.json();
};
  

interface UpdateVideoInput {
	collectionId: string;
	videoId: string
	title: string;
	description: string;
    pinned: boolean
}
export const updateVideo = async ({collectionId,videoId, title, description,pinned }: UpdateVideoInput) => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}`, {
	   method: 'PUT',
	   headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
	   body: JSON.stringify({title,description,pinned })
	});
	if (!response.ok) {
	    const errorResponse  = await response.json();
		throw new Error(errorResponse.error );
    } 
	return response.json();
};


interface PinVideoInput {
    collectionId: string;
    videoId: string;
    pinned: boolean;
}
  
export const pinVideo = async ({ collectionId, videoId, pinned }: PinVideoInput): Promise<Video> => {
const token = await getAuthToken();
const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/pin`, {
    method: 'PATCH',
    headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ pinned }),
});

if (!response.ok) {
    const errorResponse = await response.json();
    throw new Error(errorResponse.error);
}

return response.json();
};


interface DeleteVideoInput {
	collectionId: string;
	videoId: string
	
}
export const deleteVideo = async ({collectionId, videoId }: DeleteVideoInput) => {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}`, {
	   method: 'DELETE',
       headers: {'Authorization': `Bearer ${token}`}
	});
	if (!response.ok) {
	    const errorResponse  = await response.json();
		throw new Error(errorResponse.error);
    } 
	
};

interface CreateVideoInput {
	collectionId: string;
	title: string;
	description: string;
	youtubeVideoId: string;
}
export const createVideo = async ({collectionId, title, description, youtubeVideoId }: CreateVideoInput, ) => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({title, description, youtubeVideoId,timeStamp:new Date() }),
    });
    if (!response.ok) {
       const errorResponse  = await response.json();
       throw new Error(errorResponse.error);
    }
    return response.json();
};








//Keypoints
export type Keypoint = {
    time: string;
    title: string;
    description: string;
};

type FetchKeypointsResponse = {
    youtubeVideoId: string;
    keypoints: Keypoint[];
};
  
type FetchKeypointsInput = {
    collectionId: string;
    videoId: string;
};
  
export const fetchKeypoints = async ({ collectionId, videoId }: FetchKeypointsInput): Promise<FetchKeypointsResponse> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/keypoints`, {
       headers: {'Authorization': `Bearer ${token}`},  
    });
    if (!response.ok) {
       const errorResponse  = await response.json();
       throw new Error(errorResponse.error);
    }
    return response.json();
};

export const createKeypoints = async ({ collectionId, videoId }: FetchKeypointsInput): Promise<Keypoint[]> => {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/keypoints`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
    });
    if (!response.ok) {
       const errorResponse = await response.json();
       throw new Error(errorResponse.error);
    }
    return response.json();
};





// timestampNotes


// ...existing code...

// Timestamp Notes Types
export interface TimestampNote {
  id: string;
  timestamp: string; 
  title?: string;
  content: string;
  created_at: string;
  updated_at?: string;
}

interface FetchTimestampNotesInput {
  collectionId: string;
  videoId: string;
}

export async function fetchTimestampNotes({ collectionId, videoId }: FetchTimestampNotesInput): Promise<TimestampNote[]> {
  const token = await getAuthToken();
  const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/timestampNotes`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  if (!response.ok) {
    const errorResponse = await response.json();
    throw new Error(errorResponse.error);
  }
  
  return await response.json();
}

interface SaveTimestampNotesInput {
  collectionId: string;
  videoId: string;
  notes: TimestampNote[];
}

export async function saveTimestampNotes({ collectionId, videoId, notes }: SaveTimestampNotesInput): Promise<TimestampNote[]> {
  const token = await getAuthToken();
  const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/timestampNotes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(notes)
  });
  
  if (!response.ok) {
    const errorResponse = await response.json();
    console.log("Error response:", errorResponse.error);
    throw new Error(errorResponse.error);
  }
  
  return await response.json();
}





// chat
export type Message = {
    id: number,
    isUserMessage: boolean,
    message: string,
    timeFrame?: {
        startTime: number;
        endTime: number;
    }
};

interface GetMessagesInput {
    collectionId: string;
    videoId: string;
    messageId?: number | null;
}

export async function fetchMessages({collectionId, videoId, messageId}: GetMessagesInput): Promise<Message[]> {
    //The idea is basically to get messageId and make a call to backend api with messageId, the backend will use this id to track where to start from i.e
    //it will use this id in sql query to start from this and extract 10 more old messages.
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/messages?lastId=${messageId}`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }
    const messages: Message[] = await response.json();
    
    return messages; 
    
}

export interface SendMessageInput {
    collectionId: string;
    videoId: string;
    message: string;
    isUserMessage: boolean;
    timeFrame?: {
        startTime: number;
        endTime: number;
    };
}

export const sendMessage = async({collectionId, videoId, message, isUserMessage, timeFrame}: SendMessageInput) => {

    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/messages`, {
        method: "POST",
        headers: {
            'Authorization': `Bearer ${token}`,
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        },
        body: JSON.stringify({ message, isUserMessage, timeFrame }),
        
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











//Quiz
interface FetchQuestionsInput {
    collectionId: string;
    videoId: string;
}
export async function fetchQuestions({ collectionId, videoId}: FetchQuestionsInput): Promise<quiz | null> {

    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/quiz`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
    if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    }
    const questions = await response.json()
    return questions 

   
}

interface CreateQuizInput {
    collectionId: string;
    videoId: string;
    difficulty: Difficulty;
}
export async function createQuiz({collectionId, videoId, difficulty}: CreateQuizInput): Promise<quiz> {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/quiz`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({difficulty}),
        
    });

    if (!response.ok) {
	    const errorResponse= await response.json();
		throw new Error(errorResponse.error);
    } 

    const questions = await response.json()
    return questions 
}

interface SubmitQuizInput {

    collectionId: string;
    videoId: string;
    QuestionAnswers: QuestionAnswers;
}
export async function submitQuiz({collectionId, videoId, QuestionAnswers}: SubmitQuizInput): Promise<quiz> {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/quiz`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({questionAnswers:QuestionAnswers}),
        
    });

    if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    } 

    const questions = await response.json()
    return questions 

    
}












//Notes
interface fetchNotesInput {
	collectionId: string;
	videoId: string;
}
export async function fetchNotes({collectionId, videoId}: fetchNotesInput): Promise<string | null> {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/notes`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    } 
	const notes = await response.json()
    return notes
}


interface NotesInput {
	collectionId: string;
	videoId: string;
}
export async function generateNotes({collectionId, videoId}: NotesInput) {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/notes`, {
		method: "POST",
		headers: {'Authorization': `Bearer ${token}`}, 
	});
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    } 

    const notes = await response.json()
    return notes
}


interface RegenerateNotesInput {
    collectionId: string;
    videoId: string;
}
export async function regenerateNotes({collectionId, videoId}: RegenerateNotesInput) {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/notes`, {
        method: "PUT",
        headers: {'Authorization': `Bearer ${token}`}, 
    });
    if (!response.ok) {
        const errorResponse= await response.json();
        throw new Error(errorResponse.error);
    }
    const notes = await response.json();
    return notes;
}







//Summary
interface fetchSummaryInput {
	collectionId: string;
	videoId: string;
}
export async function fetchSummary({collectionId, videoId}: fetchSummaryInput): Promise<string | null> {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/summary`, {
        headers: {'Authorization': `Bearer ${token}`}
    });
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    } 
	const summary = await response.json();
	return summary;
}

interface SummaryInput {
	collectionId: string;
	videoId: string;
}
export async function generateSummary({collectionId, videoId}: SummaryInput) {
    const token = await getAuthToken();
	const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/summary`, {
		method: "POST",
		headers: {'Authorization': `Bearer ${token}`},  
	});
	if (!response.ok) {
	    const errorResponse = await response.json();
		throw new Error(errorResponse.error);
    } 

    const summary = await response.json()
    return summary
}


interface RegenerateSummaryInput {
    collectionId: string;
    videoId: string;
}

export async function regenerateSummary({collectionId, videoId}: RegenerateSummaryInput) {
    const token = await getAuthToken();
    const response = await fetch(`${baseUrl}/collections/${collectionId}/videos/${videoId}/summary`, {
        method: "PUT",
        headers: {'Authorization': `Bearer ${token}`}, 
    });
    if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.error);
    }
    const summary = await response.json();
    return summary;
}












