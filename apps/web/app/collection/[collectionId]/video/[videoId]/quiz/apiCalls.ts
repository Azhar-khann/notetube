import { Quiz, SubmitQuizRequest, SubmitQuizResponse } from './types';


const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Fetch quiz data for a specific video
 */
export async function fetchQuiz(token: string, videoId: string): Promise<Quiz | null> {
  
  const res = await fetch(`${baseUrl}/videos/${videoId}/quiz`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (res.status === 404) {
    return null; // No quiz exists yet
  }
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || errorData.message || 'Failed to fetch quiz');
  }
  
  const data = await res.json();
  return data as Quiz;
  

}

/**
 * Generate a new quiz for a video
 */
export async function generateQuiz(token: string, videoId: string): Promise<Quiz> {
  
  const res = await fetch(`${baseUrl}/videos/${videoId}/quiz/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || errorData.message || 'Failed to generate quiz');
  }
  
  const data = await res.json();
  return data as Quiz;
  
}

/**
 * Submit quiz answers and get results
 */
export async function submitQuiz(
  token: string,
  videoId: string,
  data: SubmitQuizRequest
): Promise<SubmitQuizResponse> {
  
  const res = await fetch(`${baseUrl}/videos/${videoId}/quiz/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || errorData.message || 'Failed to submit quiz');
  }
  
  const result = await res.json();
  return result as SubmitQuizResponse;
  
}