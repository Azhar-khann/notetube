import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  date,
  numeric,
  index,
  uniqueIndex,
  unique,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================
// CORE TABLES
// ============================================

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  clerkId: varchar('clerk_id', { length: 255 }).unique().notNull(),
  email: varchar('email', { length: 255 }),
  firstName: varchar('first_name', { length: 255 }),
  lastName: varchar('last_name', { length: 255 }),
  subscription: varchar('subscription', { length: 50 }).default('free'),
  status: varchar('status', { length: 50 }).default('active'),
  lemonsqueezyCustomerId: varchar('lemonsqueezy_customer_id', { length: 350 }),
  trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  color: varchar('color', { length: 7 }).notNull(),
  position: integer('position').default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const collections = pgTable('collections', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 500 }),
  description: text('description'),
  subject: varchar('subject', { length: 255 }),
  lastActivity: timestamp('last_activity').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const videos = pgTable('videos', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  collectionId: uuid('collection_id')
    .notNull()
    .references(() => collections.id, { onDelete: 'cascade' }),
  youtubeVideoId: varchar('youtube_video_id', { length: 50 }).notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  description: text('description'),
  duration: integer('duration').notNull(),
  watchProgress: integer('watch_progress').notNull(),
  completed: boolean('completed').notNull().default(false),
  breakdown: jsonb('breakdown'),
  topics: jsonb('topics'),
  status: varchar('status', { length: 20 }).notNull().default('processed'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

// ============================================
// TASK TRACKING
// ============================================

export const generationTasks = pgTable(
  'generation_tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 50 }).notNull(),
    videoId: uuid('video_id'),
    currentStep: varchar('current_step', { length: 100 }),
    status: varchar('status', { length: 20 }).notNull().default('processing'),
    result: jsonb('result'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_generation_tasks_user_status').on(t.userId, t.status),
  ]
);

// ============================================
// LEARNING FEATURES
// ============================================

export const breakdowns = pgTable(
  'breakdowns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    videoId: uuid('video_id')
      .unique()
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 500 }).notNull(),
    videoDuration: integer('video_duration').notNull(),
    overview: text('overview').notNull(),
    mainTopics: jsonb('main_topics').notNull(),
    keyTakeaways: jsonb('key_takeaways').notNull(),
    conceptMap: jsonb('concept_map').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_breakdowns_user_id').on(t.userId),
    index('idx_breakdowns_video_id').on(t.videoId),
    uniqueIndex('idx_breakdowns_user_video').on(t.userId, t.videoId),
  ]
);

export const readings = pgTable(
  'readings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    videoId: uuid('video_id')
      .unique()
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    topics: jsonb('topics').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [uniqueIndex('idx_readings_user_video').on(t.userId, t.videoId)]
);

export const quiz = pgTable(
  'quiz',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    videoId: uuid('video_id')
      .unique()
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 500 }).notNull(),
    topics: jsonb('topics').notNull(),
    isSubmitted: boolean('is_submitted').default(false),
    score: integer('score').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_quiz_user_id').on(t.userId),
    index('idx_quiz_video_id').on(t.videoId),
    uniqueIndex('idx_quiz_user_video').on(t.userId, t.videoId),
  ]
);

// ============================================
// NOTES & ANNOTATIONS
// ============================================

export const notes = pgTable(
  'notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    videoId: uuid('video_id')
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    content: jsonb('content'),
    contentHtml: text('content_html'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_notes_user_id').on(t.userId),
    index('idx_notes_video_id').on(t.videoId),
    uniqueIndex('idx_notes_user_video').on(t.userId, t.videoId),
  ]
);

export const timestampNotes = pgTable(
  'timestamp_notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    videoId: uuid('video_id')
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    timestamp: integer('timestamp').notNull(),
    note: text('note').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (t) => [
    index('idx_timestamp_notes_video_user').on(t.videoId, t.userId),
    index('idx_timestamp_notes_user').on(t.userId),
  ]
);

// ============================================
// CHAT / MESSAGING
// ============================================

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    videoId: uuid('video_id')
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    message: text('message').notNull(),
    isUserMessage: boolean('is_user_message').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_messages_video_id').on(t.videoId),
    index('idx_messages_created_at').on(t.createdAt),
    index('idx_messages_video_id_created_at').on(t.videoId, t.createdAt),
  ]
);

// ============================================
// GOALS & PROGRESS TRACKING
// ============================================

export const goals = pgTable(
  'goals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    color: varchar('color', { length: 7 }).notNull(),
    targetDate: date('target_date').notNull(),
    completed: boolean('completed').default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_goals_user_id').on(t.userId),
    index('idx_goals_created_at').on(t.userId, t.createdAt),
  ]
);

export const goalVideos = pgTable(
  'goal_videos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    videoId: uuid('video_id')
      .notNull()
      .references(() => videos.id, { onDelete: 'cascade' }),
    addedAt: timestamp('added_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique('unique_goal_video').on(t.goalId, t.videoId),
    index('idx_goal_videos_goal_id').on(t.goalId),
    index('idx_goal_videos_video_id').on(t.videoId),
  ]
);

// ============================================
// ROADMAPS
// ============================================

export const roadmaps = pgTable(
  'roadmaps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    overview: text('overview').notNull(),
    prerequisites: jsonb('prerequisites').notNull(),
    learningOutcomes: jsonb('learning_outcomes').notNull(),
    skills: jsonb('skills').notNull(),
    topics: jsonb('topics').notNull(),
    topicsCount: integer('topics_count').notNull().default(0),
    resourcesCount: integer('resources_count').notNull().default(0),
    estimatedDuration: varchar('estimated_duration', { length: 50 }),
    topSkills: jsonb('top_skills'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index('idx_roadmaps_user_id').on(t.userId),
    index('idx_roadmaps_created_at').on(t.createdAt),
    index('idx_roadmaps_user_created').on(t.userId, t.createdAt),
  ]
);

export const roadmapTopics = pgTable(
  'roadmap_topics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    roadmapId: uuid('roadmap_id')
      .notNull()
      .references(() => roadmaps.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    overview: text('overview').notNull(),
    duration: varchar('duration', { length: 100 }).notNull(),
    position: integer('position').notNull(),
    completed: boolean('completed').default(false),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique('unique_roadmap_position').on(t.roadmapId, t.position),
    index('idx_roadmap_topics_roadmap_id').on(t.roadmapId),
    index('idx_roadmap_topics_position').on(t.roadmapId, t.position),
    index('idx_roadmap_topics_completed').on(t.roadmapId, t.completed),
  ]
);

export const roadmapResources = pgTable(
  'roadmap_resources',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => roadmapTopics.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 500 }).notNull(),
    overview: varchar('overview', { length: 500 }).notNull(),
    link: varchar('link', { length: 1000 }).notNull(),
    rating: numeric('rating', { precision: 2, scale: 1 }).notNull(),
    totalduration: varchar('totalduration', { length: 100 }).notNull(),
    channel: varchar('channel', { length: 255 }).notNull(),
    type: varchar('type', { length: 20 }).notNull(),
    position: integer('position').notNull(),
    completed: boolean('completed').default(false),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique('unique_topic_position').on(t.topicId, t.position),
    check(
      'roadmap_resources_rating_check',
      sql`${t.rating} >= 0 AND ${t.rating} <= 5`
    ),
    check(
      'roadmap_resources_type_check',
      sql`${t.type} IN ('video', 'playlist')`
    ),
    index('idx_roadmap_resources_topic_id').on(t.topicId),
    index('idx_roadmap_resources_position').on(t.topicId, t.position),
    index('idx_roadmap_resources_completed').on(t.topicId, t.completed),
  ]
);

// ============================================
// NOTIFICATIONS & RECOMMENDATIONS
// ============================================

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 100 }),
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').default(false),
  resourceId: uuid('resource_id'),
  resourceType: varchar('resource_type', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const userRecommendations = pgTable(
  'user_recommendations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: varchar('user_id', { length: 300 }).notNull(),
    recommendations: jsonb('recommendations').notNull(),
    createdAt: date('created_at').notNull().defaultNow(),
  },
  (t) => [unique('unique_user_date').on(t.userId, t.createdAt)]
);
