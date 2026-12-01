/**
 * What demo/generate.ts and demo/readings.ts save in the eval cache for pnpm demo:seed: the
 * roadmap and the dashboard's recommendations, each made once by the app's own generator,
 * with every YouTube link checked with oEmbed; and readings for every topic the evals didn't
 * make them for, with every link checked.
 */
import { cachePath } from '../evals/util';
import type { StepRecord } from '../evals/context';
import type { UrlCheck } from '../evals/checks';
import type { RoadmapContent } from '../routes/roadmap/types';
import type { RecommendedContent } from '../routes/user/types';
import type { LLMTopicReadings } from '../routes/readings/types';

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

/**
 * One video's readings for its topics after the first: the evals made readings only for each
 * video's first topic (web search is billed per call), and the app makes them for every topic.
 */
export interface CachedTopicReadings {
  youtubeId: string;
  model: string;
  effort: string;
  /** One per topic after the first, by its index in the breakdown, as the app's generator made it. */
  topics: { index: number; topic: string; step: StepRecord<LLMTopicReadings> }[];
  /** Every reading's link, checked as the evals check the first topic's (evals/checks.ts). */
  readingUrls: UrlCheck[];
}

export const topicReadingsCacheFile = (youtubeId: string) => cachePath('demo', 'readings', `${youtubeId}.json`);
