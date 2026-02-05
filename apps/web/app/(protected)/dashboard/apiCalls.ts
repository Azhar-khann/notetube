import { StatsCardType, Collection, WeeklyVideoData, KnowledgeItem, RecommendedContent, MonthlyLearningHours } from "./types";

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Update functions to accept token parameter
export async function fetchUserStats(token: string): Promise<StatsCardType[]> {
  const res = await fetch(`${baseUrl}/user/stats`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch user stats');
  }
  const data = await res.json();
  return data as StatsCardType[];
}

export async function fetchCurrentCollection(token: string): Promise<Collection | null> {
  const res = await fetch(`${baseUrl}/user/collection/current`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch current collection');
  }
  
  const data = await res.json();
  return data as Collection;
}

export async function fetchWeeklyLearningActivity(token: string): Promise<WeeklyVideoData[]> {
  const res = await fetch(`${baseUrl}/user/weekly-activity`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch weekly learning activity');
  }
  const data = await res.json();
  return data as WeeklyVideoData[];
}

export async function fetchKnowledgeStructure(token: string): Promise<KnowledgeItem[]> {
  const res = await fetch(`${baseUrl}/user/knowledge-structure`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch knowledge structure');
  }
  const data = await res.json();
  return data as KnowledgeItem[];
}

export async function fetchRecommendedContent(token: string): Promise<RecommendedContent[]> {
  const res = await fetch(`${baseUrl}/user/recommendations`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch recommended content');
  }
  const data = await res.json();
  return data as RecommendedContent[];
}


export async function fetchMonthlyLearningHours(token: string): Promise<MonthlyLearningHours> {
  const res = await fetch(`${baseUrl}/user/monthly-learning-hours`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch monthly learning hours');
  }

  const data = await res.json();
  return data as MonthlyLearningHours; 

  
}