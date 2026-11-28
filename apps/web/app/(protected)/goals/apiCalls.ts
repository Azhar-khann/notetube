import { Goal, GoalFormData, UpdateGoalData, CategoryWithVideos, GOAL_COLORS } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Fetch all goals
export async function fetchGoals(token: string): Promise<Goal[]> {
  const res = await fetch(`${baseUrl}/goals`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch goals');
  }

  const data = await res.json();
  return data as Goal[];
}

// Create new goal
export async function addGoal(token: string, data: GoalFormData): Promise<Goal> {
  const res = await fetch(`${baseUrl}/goals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add goal');
  }

  const result = await res.json();
  return result as Goal;
}

// Update goal
export async function updateGoal(token: string, goalId: string, data: UpdateGoalData): Promise<void> {
  const res = await fetch(`${baseUrl}/goals/${goalId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to update goal');
  }
}

// Delete goal
export async function deleteGoal(token: string, goalId: string): Promise<void> {
  const res = await fetch(`${baseUrl}/goals/${goalId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to delete goal');
  }
}

// Add videos to goal
export async function addVideosToGoal(token: string, goalId: string, videoIds: string[]): Promise<void> {
  const res = await fetch(`${baseUrl}/goals/${goalId}/videos`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ videoIds }),
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to add videos to goal');
  }
}

// Remove video from goal
export async function removeVideoFromGoal(token: string, goalId: string, videoId: string): Promise<void> {
  const res = await fetch(`${baseUrl}/goals/${goalId}/videos/${videoId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to remove video from goal');
  }
}

// Fetch categories with videos for video selector
export async function fetchCategoriesWithVideos(token: string): Promise<CategoryWithVideos[]> {
  const res = await fetch(`${baseUrl}/goals/categories-with-videos`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch categories');
  }

  const data = await res.json();
  return data as CategoryWithVideos[];
}

// ============================================
// Utility Functions
// ============================================

// Get available colors (colors not used by existing goals)
export function getAvailableColors(existingGoals: Goal[]): string[] {
  const usedColors = new Set(existingGoals.map(g => g.color));
  return GOAL_COLORS.filter(color => !usedColors.has(color));
}
