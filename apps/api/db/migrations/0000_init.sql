CREATE TABLE "breakdowns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(500) NOT NULL,
	"video_duration" integer NOT NULL,
	"overview" text NOT NULL,
	"main_topics" jsonb NOT NULL,
	"key_takeaways" jsonb NOT NULL,
	"concept_map" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "breakdowns_video_id_unique" UNIQUE("video_id")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"color" varchar(7) NOT NULL,
	"position" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"title" varchar(500),
	"description" text,
	"subject" varchar(255),
	"last_activity" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "goal_videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"video_id" uuid NOT NULL,
	"added_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "unique_goal_video" UNIQUE("goal_id","video_id")
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"color" varchar(7) NOT NULL,
	"target_date" date NOT NULL,
	"completed" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"message" text NOT NULL,
	"is_user_message" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"content" jsonb,
	"content_html" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(100),
	"title" varchar(255) NOT NULL,
	"message" text NOT NULL,
	"is_read" boolean DEFAULT false,
	"resource_id" uuid,
	"resource_type" varchar(50),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "quiz" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(500) NOT NULL,
	"topics" jsonb NOT NULL,
	"is_submitted" boolean DEFAULT false,
	"score" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "quiz_video_id_unique" UNIQUE("video_id")
);
--> statement-breakpoint
CREATE TABLE "readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"topics" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "readings_video_id_unique" UNIQUE("video_id")
);
--> statement-breakpoint
CREATE TABLE "roadmap_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"name" varchar(500) NOT NULL,
	"overview" varchar(500) NOT NULL,
	"link" varchar(1000) NOT NULL,
	"rating" numeric(2, 1) NOT NULL,
	"totalduration" varchar(100) NOT NULL,
	"channel" varchar(255) NOT NULL,
	"type" varchar(20) NOT NULL,
	"position" integer NOT NULL,
	"completed" boolean DEFAULT false,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "unique_topic_position" UNIQUE("topic_id","position"),
	CONSTRAINT "roadmap_resources_rating_check" CHECK ("roadmap_resources"."rating" >= 0 AND "roadmap_resources"."rating" <= 5),
	CONSTRAINT "roadmap_resources_type_check" CHECK ("roadmap_resources"."type" IN ('video', 'playlist'))
);
--> statement-breakpoint
CREATE TABLE "roadmap_topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"roadmap_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"overview" text NOT NULL,
	"duration" varchar(100) NOT NULL,
	"position" integer NOT NULL,
	"completed" boolean DEFAULT false,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "unique_roadmap_position" UNIQUE("roadmap_id","position")
);
--> statement-breakpoint
CREATE TABLE "roadmaps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"overview" text NOT NULL,
	"prerequisites" jsonb NOT NULL,
	"learning_outcomes" jsonb NOT NULL,
	"skills" jsonb NOT NULL,
	"topics" jsonb NOT NULL,
	"topics_count" integer DEFAULT 0 NOT NULL,
	"resources_count" integer DEFAULT 0 NOT NULL,
	"estimated_duration" varchar(50),
	"top_skills" jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "timestamp_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"timestamp" integer NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar(300) NOT NULL,
	"recommendations" jsonb NOT NULL,
	"created_at" date DEFAULT now() NOT NULL,
	CONSTRAINT "unique_user_date" UNIQUE("user_id","created_at")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_id" varchar(255) NOT NULL,
	"email" varchar(255),
	"first_name" varchar(255),
	"last_name" varchar(255),
	"subscription" varchar(50) DEFAULT 'free',
	"status" varchar(50) DEFAULT 'active',
	"lemonsqueezy_customer_id" varchar(350),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id")
);
--> statement-breakpoint
CREATE TABLE "videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"collection_id" uuid NOT NULL,
	"youtube_video_id" varchar(50) NOT NULL,
	"title" varchar(500) NOT NULL,
	"description" text,
	"duration" integer NOT NULL,
	"watch_progress" integer NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"breakdown" jsonb,
	"topics" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "breakdowns" ADD CONSTRAINT "breakdowns_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "breakdowns" ADD CONSTRAINT "breakdowns_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_videos" ADD CONSTRAINT "goal_videos_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_videos" ADD CONSTRAINT "goal_videos_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "readings" ADD CONSTRAINT "readings_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "readings" ADD CONSTRAINT "readings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_resources" ADD CONSTRAINT "roadmap_resources_topic_id_roadmap_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."roadmap_topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_topics" ADD CONSTRAINT "roadmap_topics_roadmap_id_roadmaps_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmaps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timestamp_notes" ADD CONSTRAINT "timestamp_notes_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timestamp_notes" ADD CONSTRAINT "timestamp_notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_breakdowns_user_id" ON "breakdowns" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_breakdowns_video_id" ON "breakdowns" USING btree ("video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_breakdowns_user_video" ON "breakdowns" USING btree ("user_id","video_id");--> statement-breakpoint
CREATE INDEX "idx_goal_videos_goal_id" ON "goal_videos" USING btree ("goal_id");--> statement-breakpoint
CREATE INDEX "idx_goal_videos_video_id" ON "goal_videos" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "idx_goals_user_id" ON "goals" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_goals_created_at" ON "goals" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_messages_video_id" ON "messages" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "idx_messages_created_at" ON "messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_messages_video_id_created_at" ON "messages" USING btree ("video_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_notes_user_id" ON "notes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_notes_video_id" ON "notes" USING btree ("video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_notes_user_video" ON "notes" USING btree ("user_id","video_id");--> statement-breakpoint
CREATE INDEX "idx_quiz_user_id" ON "quiz" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_quiz_video_id" ON "quiz" USING btree ("video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_quiz_user_video" ON "quiz" USING btree ("user_id","video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_readings_user_video" ON "readings" USING btree ("user_id","video_id");--> statement-breakpoint
CREATE INDEX "idx_roadmap_resources_topic_id" ON "roadmap_resources" USING btree ("topic_id");--> statement-breakpoint
CREATE INDEX "idx_roadmap_resources_position" ON "roadmap_resources" USING btree ("topic_id","position");--> statement-breakpoint
CREATE INDEX "idx_roadmap_resources_completed" ON "roadmap_resources" USING btree ("topic_id","completed");--> statement-breakpoint
CREATE INDEX "idx_roadmap_topics_roadmap_id" ON "roadmap_topics" USING btree ("roadmap_id");--> statement-breakpoint
CREATE INDEX "idx_roadmap_topics_position" ON "roadmap_topics" USING btree ("roadmap_id","position");--> statement-breakpoint
CREATE INDEX "idx_roadmap_topics_completed" ON "roadmap_topics" USING btree ("roadmap_id","completed");--> statement-breakpoint
CREATE INDEX "idx_roadmaps_user_id" ON "roadmaps" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_roadmaps_created_at" ON "roadmaps" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_roadmaps_user_created" ON "roadmaps" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_timestamp_notes_video_user" ON "timestamp_notes" USING btree ("video_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_timestamp_notes_user" ON "timestamp_notes" USING btree ("user_id");