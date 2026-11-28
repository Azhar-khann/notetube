
export interface RoadmapCard {
  id: string;
  title: string;
  overview: string;
  createdAt: string;
  topicsCount: number;
  resourcesCount: number;
  estimatedDuration: string;
  skillsCount: number;
  topSkills: string[]; // Top 3-4 skills to display

}

export interface CreateRoadmapRequest {
  prompt: string;
}

export interface CreateRoadmapResponse {
  roadmapId: string;
}