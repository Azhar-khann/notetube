/**
 * What demo/generate.ts saves in the eval cache for pnpm demo:seed: the roadmap and the
 * dashboard's recommendations, each made once by the app's own generator, with every
 * YouTube link checked with oEmbed.
 */
import { cachePath } from '../evals/util';
import type { RoadmapContent } from '../routes/roadmap/types';
import type { RecommendedContent } from '../routes/user/types';

export interface LinkCheck {
  link: string;
  ok: boolean; // oEmbed found the video or playlist
  status?: number; // oEmbed's HTTP status; missing when the request itself failed
  title?: string; // as YouTube reports it, for comparison with the model's
  author?: string;
  error?: string;
  checkedAt: string;
}

interface Generated {
  model: string;
  effort: string;
  generatedAt: string;
  usage: { calls: number; inputTokens: number; outputTokens: number };
  costUsd: number;
  linkChecks: LinkCheck[];
}

export interface CachedRoadmap extends Generated {
  goal: string;
  roadmap: RoadmapContent;
}

export interface CachedRecommendations extends Generated {
  recommendations: RecommendedContent[];
}

export const roadmapCacheFile = () => cachePath('demo', 'roadmap.json');
export const recommendationsCacheFile = () => cachePath('demo', 'recommendations.json');
