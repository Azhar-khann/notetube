import { db } from '../../db';
import { roadmaps, roadmapTopics, roadmapResources } from '../../db/schema';
import { eq, and, sql, desc, asc, gt, lt, gte, lte } from 'drizzle-orm';
import {
  RoadmapContent,
  Roadmap,
  RoadmapSummary,
  Topic,
  VideoResource,
  TopicResponse,
  ResourceResponse,
  CompletionResponse
} from './types';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Parse duration string to min/max weeks
 * Examples: "2-3 days" -> {min: 0.29, max: 0.43}, "1-2 weeks" -> {min: 1, max: 2}
 */
function parseDuration(duration: string): { min: number; max: number } {
  const match = duration.match(/(\d+)[-–](\d+)\s*(day|week)/i);
  if (!match) return { min: 0, max: 0 };

  const [, minVal, maxVal, unit] = match;
  const min = parseInt(minVal);
  const max = parseInt(maxVal);

  if (unit.toLowerCase().startsWith('day')) {
    return { min: min / 7, max: max / 7 };
  }
  return { min, max };
}

/**
 * Calculate estimated duration from topic durations
 * Aggregates all topic durations into overall estimate like "8-12 weeks"
 */
function calculateEstimatedDuration(topics: Topic[]): string {
  let minWeeks = 0;
  let maxWeeks = 0;

  for (const topic of topics) {
    const { min, max } = parseDuration(topic.duration);
    minWeeks += min;
    maxWeeks += max;
  }

  // Round to nearest integer
  const minRounded = Math.ceil(minWeeks);
  const maxRounded = Math.ceil(maxWeeks);

  return `${minRounded}-${maxRounded} weeks`;
}

/**
 * Compute aggregate statistics from roadmap content for caching
 */
function computeRoadmapStats(content: RoadmapContent) {
  const topicsCount = content.topics.length;
  const resourcesCount = content.topics.reduce(
    (sum, topic) => sum + topic.resources.length,
    0
  );

  // Extract top 3-4 skills for preview
  const topSkills = content.skills.slice(0, 4);

  // Calculate estimated duration from topic durations
  const estimatedDuration = calculateEstimatedDuration(content.topics);

  return {
    topicsCount,
    resourcesCount,
    topSkills,
    estimatedDuration,
    skillsCount: content.skills.length
  };
}

/**
 * Calculate progress statistics for a roadmap
 */
async function calculateRoadmapProgress(roadmapId: string) {
  // Get topic statistics
  const [topicStats] = await db
    .select({
      totalTopics: sql<number>`COUNT(*)::integer`,
      completedTopics: sql<number>`COUNT(CASE WHEN ${roadmapTopics.completed} = true THEN 1 END)::integer`,
    })
    .from(roadmapTopics)
    .where(eq(roadmapTopics.roadmapId, roadmapId));

  // Get resource statistics
  const [resourceStats] = await db
    .select({
      totalResources: sql<number>`COUNT(${roadmapResources.id})::integer`,
      completedResources: sql<number>`COUNT(CASE WHEN ${roadmapResources.completed} = true THEN 1 END)::integer`,
    })
    .from(roadmapResources)
    .innerJoin(roadmapTopics, eq(roadmapResources.topicId, roadmapTopics.id))
    .where(eq(roadmapTopics.roadmapId, roadmapId));

  const totalTopics = topicStats.totalTopics;
  const completedTopics = topicStats.completedTopics;
  const totalResources = resourceStats.totalResources;
  const completedResources = resourceStats.completedResources;

  const progressPercentage = totalResources > 0
    ? Math.round((completedResources / totalResources) * 100)
    : 0;

  return {
    totalTopics,
    completedTopics,
    totalResources,
    completedResources,
    progressPercentage
  };
}

/**
 * Check if all resources in a topic are completed and auto-complete/uncomplete topic
 */
async function checkAndAutoCompleteTopic(topicId: string): Promise<void> {
  const [resourceStats] = await db
    .select({
      total: sql<number>`COUNT(*)::integer`,
      completedCount: sql<number>`COUNT(CASE WHEN ${roadmapResources.completed} = true THEN 1 END)::integer`,
    })
    .from(roadmapResources)
    .where(eq(roadmapResources.topicId, topicId));

  const { total, completedCount } = resourceStats;

  if (total > 0 && total === completedCount) {
    // All resources completed - mark topic as completed
    await db
      .update(roadmapTopics)
      .set({
        completed: true,
        completedAt: sql`CURRENT_TIMESTAMP`,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(roadmapTopics.id, topicId));
  } else {
    // Not all resources completed - mark topic as incomplete
    await db
      .update(roadmapTopics)
      .set({
        completed: false,
        completedAt: null,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(roadmapTopics.id, topicId));
  }
}

// ============================================================================
// Core Database Functions
// ============================================================================

/**
 * Create a new roadmap with normalized tables
 * Creates roadmap, topics, and resources in separate tables
 */
export async function createRoadmap(
  userId: string,
  content: RoadmapContent
): Promise<string> {
  const stats = computeRoadmapStats(content);

  // Create roadmap with empty JSONB topics array
  const [roadmapRow] = await db
    .insert(roadmaps)
    .values({
      userId,
      title: content.title,
      overview: content.overview,
      prerequisites: content.prerequisites,
      learningOutcomes: content.learningOutcomes,
      skills: content.skills,
      topics: sql`'[]'::jsonb`,
      topicsCount: stats.topicsCount,
      resourcesCount: stats.resourcesCount,
      estimatedDuration: stats.estimatedDuration,
      topSkills: stats.topSkills,
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: roadmaps.id });

  const roadmapId = roadmapRow.id;

  // Create topics in normalized table
  for (let i = 0; i < content.topics.length; i++) {
    const topic = content.topics[i];

    const [topicRow] = await db
      .insert(roadmapTopics)
      .values({
        roadmapId,
        name: topic.name,
        overview: topic.overview,
        duration: topic.duration,
        position: i,
      })
      .returning({ id: roadmapTopics.id });

    const topicId = topicRow.id;

    // Create resources for this topic
    for (let j = 0; j < topic.resources.length; j++) {
      const resource = topic.resources[j];

      await db
        .insert(roadmapResources)
        .values({
          topicId,
          name: resource.name,
          overview: resource.overview,
          link: resource.link,
          rating: String(resource.rating),
          totalduration: resource.totalduration,
          channel: resource.channel,
          type: resource.type,
          position: j,
        });
    }
  }

  return roadmapId;
}

/**
 * Get all roadmaps for a user (summary view)
 * Returns cached statistics for fast performance
 */
export async function getAllRoadmaps(
  userId: string
): Promise<RoadmapSummary[]> {
  const rows = await db
    .select({
      id: roadmaps.id,
      title: roadmaps.title,
      overview: roadmaps.overview,
      createdAt: roadmaps.createdAt,
      topicsCount: roadmaps.topicsCount,
      resourcesCount: roadmaps.resourcesCount,
      estimatedDuration: roadmaps.estimatedDuration,
      skillsCount: sql<number>`jsonb_array_length(${roadmaps.skills})`,
      topSkills: roadmaps.topSkills,
    })
    .from(roadmaps)
    .where(eq(roadmaps.userId, userId))
    .orderBy(desc(roadmaps.createdAt));

  return rows.map(row => ({
    id: row.id,
    title: row.title,
    overview: row.overview,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    topicsCount: row.topicsCount,
    resourcesCount: row.resourcesCount,
    estimatedDuration: row.estimatedDuration ?? '',
    skillsCount: row.skillsCount,
    topSkills: row.topSkills as string[],
  }));
}

/**
 * Get a single roadmap by ID (full details) from normalized tables
 * Returns complete roadmap with all topics and resources
 */
export async function getRoadmapById(
  roadmapId: string,
  userId: string
): Promise<Roadmap | null> {
  // Fetch roadmap
  const [roadmap] = await db
    .select({
      id: roadmaps.id,
      title: roadmaps.title,
      overview: roadmaps.overview,
      prerequisites: roadmaps.prerequisites,
      learningOutcomes: roadmaps.learningOutcomes,
      skills: roadmaps.skills,
      createdAt: roadmaps.createdAt,
    })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)));

  if (!roadmap) {
    return null;
  }

  // Fetch topics with resources
  const topicRows = await db
    .select({
      id: roadmapTopics.id,
      name: roadmapTopics.name,
      overview: roadmapTopics.overview,
      duration: roadmapTopics.duration,
      position: roadmapTopics.position,
      completed: roadmapTopics.completed,
      completedAt: roadmapTopics.completedAt,
    })
    .from(roadmapTopics)
    .where(eq(roadmapTopics.roadmapId, roadmapId))
    .orderBy(asc(roadmapTopics.position));

  const topics: Topic[] = [];

  for (const topicRow of topicRows) {
    const resourceRows = await db
      .select({
        id: roadmapResources.id,
        name: roadmapResources.name,
        overview: roadmapResources.overview,
        link: roadmapResources.link,
        rating: roadmapResources.rating,
        totalduration: roadmapResources.totalduration,
        channel: roadmapResources.channel,
        type: roadmapResources.type,
        position: roadmapResources.position,
        completed: roadmapResources.completed,
        completedAt: roadmapResources.completedAt,
      })
      .from(roadmapResources)
      .where(eq(roadmapResources.topicId, topicRow.id))
      .orderBy(asc(roadmapResources.position));

    const resources: VideoResource[] = resourceRows.map(r => ({
      id: r.id,
      name: r.name,
      overview: r.overview,
      link: r.link,
      rating: parseFloat(r.rating),
      totalduration: r.totalduration,
      channel: r.channel,
      type: r.type as 'video' | 'playlist',
      completed: r.completed ?? false,
      completedAt: r.completedAt instanceof Date
        ? r.completedAt.toISOString()
        : r.completedAt
          ? String(r.completedAt)
          : undefined,
    }));

    topics.push({
      id: topicRow.id,
      name: topicRow.name,
      overview: topicRow.overview,
      duration: topicRow.duration,
      resources,
      completed: topicRow.completed ?? false,
      completedAt: topicRow.completedAt instanceof Date
        ? topicRow.completedAt.toISOString()
        : topicRow.completedAt
          ? String(topicRow.completedAt)
          : undefined,
    });
  }

  // Calculate progress
  const progress = await calculateRoadmapProgress(roadmapId);

  return {
    id: roadmap.id,
    title: roadmap.title,
    overview: roadmap.overview,
    prerequisites: roadmap.prerequisites as string[],
    learningOutcomes: roadmap.learningOutcomes as string[],
    skills: roadmap.skills as string[],
    topics,
    createdAt: roadmap.createdAt instanceof Date ? roadmap.createdAt.toISOString() : String(roadmap.createdAt ?? ''),
    ...progress
  };
}

/**
 * Update a roadmap's title
 * Returns updated roadmap if successful, null if not found
 */
export async function updateRoadmap(
  roadmapId: string,
  userId: string,
  title: string
): Promise<{ id: string; title: string } | null> {
  const [row] = await db
    .update(roadmaps)
    .set({
      title,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)))
    .returning({
      id: roadmaps.id,
      title: roadmaps.title,
    });

  if (!row) {
    return null;
  }

  return { id: row.id, title: row.title };
}

/**
 * Delete a roadmap
 * Returns true if deleted, false if not found
 */
export async function deleteRoadmap(
  roadmapId: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)))
    .returning({ id: roadmaps.id });

  return result.length > 0;
}

/**
 * Get user's roadmap count (for future subscription limits)
 */
export async function getUserRoadmapCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`COUNT(*)::integer` })
    .from(roadmaps)
    .where(eq(roadmaps.userId, userId));

  return row.count;
}

// ============================================================================
// Topic CRUD Functions
// ============================================================================

/**
 * Add a new topic to a roadmap
 */
export async function addTopic(
  roadmapId: string,
  userId: string,
  name: string,
  overview: string,
  duration: string
): Promise<TopicResponse | null> {
  // Verify roadmap exists and belongs to user
  const [roadmapCheck] = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)));

  if (!roadmapCheck) {
    return null;
  }

  // Get next position
  const [positionResult] = await db
    .select({
      nextPosition: sql<number>`COALESCE(MAX(${roadmapTopics.position}), -1) + 1`,
    })
    .from(roadmapTopics)
    .where(eq(roadmapTopics.roadmapId, roadmapId));

  const nextPosition = positionResult.nextPosition;

  const [row] = await db
    .insert(roadmapTopics)
    .values({
      roadmapId,
      name,
      overview,
      duration,
      position: nextPosition,
    })
    .returning({
      id: roadmapTopics.id,
      roadmapId: roadmapTopics.roadmapId,
      name: roadmapTopics.name,
      overview: roadmapTopics.overview,
      duration: roadmapTopics.duration,
      position: roadmapTopics.position,
      completed: roadmapTopics.completed,
      completedAt: roadmapTopics.completedAt,
      createdAt: roadmapTopics.createdAt,
      updatedAt: roadmapTopics.updatedAt,
    });

  // Update roadmap's updated_at and topics_count
  await db
    .update(roadmaps)
    .set({
      topicsCount: sql`${roadmaps.topicsCount} + 1`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(roadmaps.id, roadmapId));

  return {
    id: row.id,
    roadmapId: row.roadmapId,
    name: row.name,
    overview: row.overview,
    duration: row.duration,
    position: row.position,
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Update a topic
 */
export async function updateTopic(
  roadmapId: string,
  topicId: string,
  userId: string,
  name?: string,
  overview?: string,
  duration?: string
): Promise<TopicResponse | null> {
  // Verify roadmap exists and belongs to user
  const [roadmapCheck] = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)));

  if (!roadmapCheck) {
    return null;
  }

  const [row] = await db
    .update(roadmapTopics)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(overview !== undefined ? { overview } : {}),
      ...(duration !== undefined ? { duration } : {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(roadmapTopics.id, topicId), eq(roadmapTopics.roadmapId, roadmapId)))
    .returning({
      id: roadmapTopics.id,
      roadmapId: roadmapTopics.roadmapId,
      name: roadmapTopics.name,
      overview: roadmapTopics.overview,
      duration: roadmapTopics.duration,
      position: roadmapTopics.position,
      completed: roadmapTopics.completed,
      completedAt: roadmapTopics.completedAt,
      createdAt: roadmapTopics.createdAt,
      updatedAt: roadmapTopics.updatedAt,
    });

  if (!row) {
    return null;
  }

  // Update roadmap's updated_at
  await db
    .update(roadmaps)
    .set({ updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(roadmaps.id, roadmapId));

  return {
    id: row.id,
    roadmapId: row.roadmapId,
    name: row.name,
    overview: row.overview,
    duration: row.duration,
    position: row.position,
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Delete a topic (cascades to resources)
 */
export async function deleteTopic(
  roadmapId: string,
  topicId: string,
  userId: string
): Promise<boolean> {
  // Verify roadmap exists and belongs to user
  const [roadmapCheck] = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)));

  if (!roadmapCheck) {
    return false;
  }

  // Get resource count before deletion
  const [resourceCountResult] = await db
    .select({ resourceCount: sql<number>`COUNT(*)::integer` })
    .from(roadmapResources)
    .where(eq(roadmapResources.topicId, topicId));

  const resourceCount = resourceCountResult.resourceCount;

  // Delete topic (cascades to resources)
  const result = await db
    .delete(roadmapTopics)
    .where(and(eq(roadmapTopics.id, topicId), eq(roadmapTopics.roadmapId, roadmapId)))
    .returning({ id: roadmapTopics.id });

  if (result.length > 0) {
    // Update roadmap's counts and updated_at
    await db
      .update(roadmaps)
      .set({
        topicsCount: sql`${roadmaps.topicsCount} - 1`,
        resourcesCount: sql`${roadmaps.resourcesCount} - ${resourceCount}`,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(roadmaps.id, roadmapId));
    return true;
  }

  return false;
}

/**
 * Toggle topic completion
 */
export async function toggleTopicCompletion(
  roadmapId: string,
  topicId: string,
  userId: string,
  completed: boolean
): Promise<CompletionResponse | null> {
  // Verify roadmap exists and belongs to user
  const [roadmapCheck] = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)));

  if (!roadmapCheck) {
    return null;
  }

  const [row] = completed
    ? await db
        .update(roadmapTopics)
        .set({
          completed,
          completedAt: sql`CURRENT_TIMESTAMP`,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(and(eq(roadmapTopics.id, topicId), eq(roadmapTopics.roadmapId, roadmapId)))
        .returning({
          completed: roadmapTopics.completed,
          completedAt: roadmapTopics.completedAt,
        })
    : await db
        .update(roadmapTopics)
        .set({
          completed,
          completedAt: null,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(and(eq(roadmapTopics.id, topicId), eq(roadmapTopics.roadmapId, roadmapId)))
        .returning({
          completed: roadmapTopics.completed,
          completedAt: roadmapTopics.completedAt,
        });

  if (!row) {
    return null;
  }

  return {
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
  };
}

/**
 * Reorder a topic to a new position
 * Shifts other topics' positions to maintain UNIQUE constraint
 */
export async function reorderTopic(
  roadmapId: string,
  topicId: string,
  userId: string,
  newPosition: number
): Promise<TopicResponse | null> {
  // Verify roadmap exists and belongs to user
  const [roadmapCheck] = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)));

  if (!roadmapCheck) {
    return null;
  }

  // Get current position of the topic
  const [topicResult] = await db
    .select({ position: roadmapTopics.position })
    .from(roadmapTopics)
    .where(and(eq(roadmapTopics.id, topicId), eq(roadmapTopics.roadmapId, roadmapId)));

  if (!topicResult) {
    return null;
  }

  const oldPosition = topicResult.position;

  // If position hasn't changed, just return the topic
  if (oldPosition === newPosition) {
    const [row] = await db
      .select({
        id: roadmapTopics.id,
        roadmapId: roadmapTopics.roadmapId,
        name: roadmapTopics.name,
        overview: roadmapTopics.overview,
        duration: roadmapTopics.duration,
        position: roadmapTopics.position,
        completed: roadmapTopics.completed,
        completedAt: roadmapTopics.completedAt,
        createdAt: roadmapTopics.createdAt,
        updatedAt: roadmapTopics.updatedAt,
      })
      .from(roadmapTopics)
      .where(eq(roadmapTopics.id, topicId));

    if (!row) return null;

    return {
      id: row.id,
      roadmapId: row.roadmapId,
      name: row.name,
      overview: row.overview,
      duration: row.duration,
      position: row.position,
      completed: row.completed ?? false,
      completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
      updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
    };
  }

  // Temporarily set the topic to a position outside the range
  await db
    .update(roadmapTopics)
    .set({ position: -1 })
    .where(eq(roadmapTopics.id, topicId));

  // Shift other topics' positions
  if (newPosition > oldPosition) {
    // Moving down: decrement positions between old and new
    await db
      .update(roadmapTopics)
      .set({ position: sql`${roadmapTopics.position} - 1` })
      .where(
        and(
          eq(roadmapTopics.roadmapId, roadmapId),
          gt(roadmapTopics.position, oldPosition),
          lte(roadmapTopics.position, newPosition)
        )
      );
  } else {
    // Moving up: increment positions between new and old
    await db
      .update(roadmapTopics)
      .set({ position: sql`${roadmapTopics.position} + 1` })
      .where(
        and(
          eq(roadmapTopics.roadmapId, roadmapId),
          gte(roadmapTopics.position, newPosition),
          lt(roadmapTopics.position, oldPosition)
        )
      );
  }

  // Update the target topic to the new position
  const [row] = await db
    .update(roadmapTopics)
    .set({
      position: newPosition,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(roadmapTopics.id, topicId))
    .returning({
      id: roadmapTopics.id,
      roadmapId: roadmapTopics.roadmapId,
      name: roadmapTopics.name,
      overview: roadmapTopics.overview,
      duration: roadmapTopics.duration,
      position: roadmapTopics.position,
      completed: roadmapTopics.completed,
      completedAt: roadmapTopics.completedAt,
      createdAt: roadmapTopics.createdAt,
      updatedAt: roadmapTopics.updatedAt,
    });

  // Update roadmap's updated_at
  await db
    .update(roadmaps)
    .set({ updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(roadmaps.id, roadmapId));

  if (!row) return null;

  return {
    id: row.id,
    roadmapId: row.roadmapId,
    name: row.name,
    overview: row.overview,
    duration: row.duration,
    position: row.position,
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

// ============================================================================
// Resource CRUD Functions
// ============================================================================

/**
 * Add a new resource to a topic
 */
export async function addResource(
  roadmapId: string,
  topicId: string,
  userId: string,
  resourceData: {
    name: string;
    overview: string;
    link: string;
    rating: number;
    totalduration: string;
    channel: string;
    type: 'video' | 'playlist';
  }
): Promise<ResourceResponse | null> {
  // Verify roadmap and topic exist
  const [topicCheck] = await db
    .select({ id: roadmapTopics.id })
    .from(roadmapTopics)
    .innerJoin(roadmaps, eq(roadmapTopics.roadmapId, roadmaps.id))
    .where(
      and(
        eq(roadmapTopics.id, topicId),
        eq(roadmapTopics.roadmapId, roadmapId),
        eq(roadmaps.userId, userId)
      )
    );

  if (!topicCheck) {
    return null;
  }

  // Get next position
  const [positionResult] = await db
    .select({
      nextPosition: sql<number>`COALESCE(MAX(${roadmapResources.position}), -1) + 1`,
    })
    .from(roadmapResources)
    .where(eq(roadmapResources.topicId, topicId));

  const nextPosition = positionResult.nextPosition;

  const [row] = await db
    .insert(roadmapResources)
    .values({
      topicId,
      name: resourceData.name,
      overview: resourceData.overview,
      link: resourceData.link,
      rating: String(resourceData.rating),
      totalduration: resourceData.totalduration,
      channel: resourceData.channel,
      type: resourceData.type,
      position: nextPosition,
    })
    .returning({
      id: roadmapResources.id,
      topicId: roadmapResources.topicId,
      name: roadmapResources.name,
      overview: roadmapResources.overview,
      link: roadmapResources.link,
      rating: roadmapResources.rating,
      totalduration: roadmapResources.totalduration,
      channel: roadmapResources.channel,
      type: roadmapResources.type,
      position: roadmapResources.position,
      completed: roadmapResources.completed,
      completedAt: roadmapResources.completedAt,
      createdAt: roadmapResources.createdAt,
      updatedAt: roadmapResources.updatedAt,
    });

  // Update roadmap's resources_count and updated_at
  await db
    .update(roadmaps)
    .set({
      resourcesCount: sql`${roadmaps.resourcesCount} + 1`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(roadmaps.id, roadmapId));

  return {
    id: row.id,
    topicId: row.topicId,
    name: row.name,
    overview: row.overview,
    link: row.link,
    rating: parseFloat(row.rating),
    totalduration: row.totalduration,
    channel: row.channel,
    type: row.type as 'video' | 'playlist',
    position: row.position,
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Update a resource
 */
export async function updateResource(
  roadmapId: string,
  topicId: string,
  resourceId: string,
  userId: string,
  updateData: {
    name?: string;
    overview?: string;
    link?: string;
    rating?: number;
    totalduration?: string;
    channel?: string;
    type?: 'video' | 'playlist';
  }
): Promise<ResourceResponse | null> {
  // Verify roadmap and topic exist
  const [topicCheck] = await db
    .select({ id: roadmapTopics.id })
    .from(roadmapTopics)
    .innerJoin(roadmaps, eq(roadmapTopics.roadmapId, roadmaps.id))
    .where(
      and(
        eq(roadmapTopics.id, topicId),
        eq(roadmapTopics.roadmapId, roadmapId),
        eq(roadmaps.userId, userId)
      )
    );

  if (!topicCheck) {
    return null;
  }

  const [row] = await db
    .update(roadmapResources)
    .set({
      ...(updateData.name !== undefined ? { name: updateData.name } : {}),
      ...(updateData.overview !== undefined ? { overview: updateData.overview } : {}),
      ...(updateData.link !== undefined ? { link: updateData.link } : {}),
      ...(updateData.rating !== undefined ? { rating: String(updateData.rating) } : {}),
      ...(updateData.totalduration !== undefined ? { totalduration: updateData.totalduration } : {}),
      ...(updateData.channel !== undefined ? { channel: updateData.channel } : {}),
      ...(updateData.type !== undefined ? { type: updateData.type } : {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(roadmapResources.id, resourceId), eq(roadmapResources.topicId, topicId)))
    .returning({
      id: roadmapResources.id,
      topicId: roadmapResources.topicId,
      name: roadmapResources.name,
      overview: roadmapResources.overview,
      link: roadmapResources.link,
      rating: roadmapResources.rating,
      totalduration: roadmapResources.totalduration,
      channel: roadmapResources.channel,
      type: roadmapResources.type,
      position: roadmapResources.position,
      completed: roadmapResources.completed,
      completedAt: roadmapResources.completedAt,
      createdAt: roadmapResources.createdAt,
      updatedAt: roadmapResources.updatedAt,
    });

  if (!row) {
    return null;
  }

  // Update roadmap's updated_at
  await db
    .update(roadmaps)
    .set({ updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(roadmaps.id, roadmapId));

  return {
    id: row.id,
    topicId: row.topicId,
    name: row.name,
    overview: row.overview,
    link: row.link,
    rating: parseFloat(row.rating),
    totalduration: row.totalduration,
    channel: row.channel,
    type: row.type as 'video' | 'playlist',
    position: row.position,
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Delete a resource
 */
export async function deleteResource(
  roadmapId: string,
  topicId: string,
  resourceId: string,
  userId: string
): Promise<boolean> {
  // Verify roadmap and topic exist
  const [topicCheck] = await db
    .select({ id: roadmapTopics.id })
    .from(roadmapTopics)
    .innerJoin(roadmaps, eq(roadmapTopics.roadmapId, roadmaps.id))
    .where(
      and(
        eq(roadmapTopics.id, topicId),
        eq(roadmapTopics.roadmapId, roadmapId),
        eq(roadmaps.userId, userId)
      )
    );

  if (!topicCheck) {
    return false;
  }

  const result = await db
    .delete(roadmapResources)
    .where(and(eq(roadmapResources.id, resourceId), eq(roadmapResources.topicId, topicId)))
    .returning({ id: roadmapResources.id });

  if (result.length > 0) {
    // Update roadmap's resources_count and updated_at
    await db
      .update(roadmaps)
      .set({
        resourcesCount: sql`${roadmaps.resourcesCount} - 1`,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(roadmaps.id, roadmapId));

    // Check if topic should be auto-uncompleted
    await checkAndAutoCompleteTopic(topicId);

    return true;
  }

  return false;
}

/**
 * Toggle resource completion
 */
export async function toggleResourceCompletion(
  roadmapId: string,
  topicId: string,
  resourceId: string,
  userId: string,
  completed: boolean
): Promise<CompletionResponse | null> {
  // Verify roadmap and topic exist
  const [topicCheck] = await db
    .select({ id: roadmapTopics.id })
    .from(roadmapTopics)
    .innerJoin(roadmaps, eq(roadmapTopics.roadmapId, roadmaps.id))
    .where(
      and(
        eq(roadmapTopics.id, topicId),
        eq(roadmapTopics.roadmapId, roadmapId),
        eq(roadmaps.userId, userId)
      )
    );

  if (!topicCheck) {
    return null;
  }

  const [row] = completed
    ? await db
        .update(roadmapResources)
        .set({
          completed,
          completedAt: sql`CURRENT_TIMESTAMP`,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(and(eq(roadmapResources.id, resourceId), eq(roadmapResources.topicId, topicId)))
        .returning({
          completed: roadmapResources.completed,
          completedAt: roadmapResources.completedAt,
        })
    : await db
        .update(roadmapResources)
        .set({
          completed,
          completedAt: null,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(and(eq(roadmapResources.id, resourceId), eq(roadmapResources.topicId, topicId)))
        .returning({
          completed: roadmapResources.completed,
          completedAt: roadmapResources.completedAt,
        });

  if (!row) {
    return null;
  }

  // Check if topic should be auto-completed/uncompleted
  await checkAndAutoCompleteTopic(topicId);

  return {
    completed: row.completed ?? false,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt ? String(row.completedAt) : undefined,
  };
}
