-- Adds sprints with their commitments, daily snapshots and reports, and working time per person.
CREATE TYPE "public"."sprint_status" AS ENUM('planned', 'active', 'completed');--> statement-breakpoint
ALTER TYPE "public"."activity_field" ADD VALUE 'sprint' BEFORE 'milestone';--> statement-breakpoint
CREATE TABLE "sprint_commitments" (
	"sprint_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"task_key" text NOT NULL,
	"title" text NOT NULL,
	"points" smallint,
	"estimate_minutes" integer,
	CONSTRAINT "sprint_commitments_sprint_id_task_id_pk" PRIMARY KEY("sprint_id","task_id")
);
--> statement-breakpoint
CREATE TABLE "sprint_daily_snapshots" (
	"sprint_id" uuid NOT NULL,
	"day" date NOT NULL,
	"scope_points" integer NOT NULL,
	"scope_minutes" integer NOT NULL,
	"scope_tasks" integer NOT NULL,
	"done_points" integer NOT NULL,
	"done_minutes" integer NOT NULL,
	"done_tasks" integer NOT NULL,
	CONSTRAINT "sprint_daily_snapshots_sprint_id_day_pk" PRIMARY KEY("sprint_id","day")
);
--> statement-breakpoint
CREATE TABLE "sprint_reports" (
	"sprint_id" uuid PRIMARY KEY NOT NULL,
	"report" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sprints" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"goal" text DEFAULT '' NOT NULL,
	"status" "sprint_status" DEFAULT 'planned' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sprints_end_after_start" CHECK ("sprints"."end_date" >= "sprints"."start_date")
);
--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "sprint_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "minutes_per_workday" integer DEFAULT 480 NOT NULL;--> statement-breakpoint
ALTER TABLE "sprint_commitments" ADD CONSTRAINT "sprint_commitments_sprint_id_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."sprints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sprint_daily_snapshots" ADD CONSTRAINT "sprint_daily_snapshots_sprint_id_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."sprints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sprint_reports" ADD CONSTRAINT "sprint_reports_sprint_id_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."sprints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sprints" ADD CONSTRAINT "sprints_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sprints_project_index" ON "sprints" USING btree ("project_id","start_date");--> statement-breakpoint
CREATE UNIQUE INDEX "sprints_one_active_per_project" ON "sprints" USING btree ("project_id") WHERE "sprints"."status" = 'active';--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_sprint_id_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."sprints"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_sprint_index" ON "tasks" USING btree ("sprint_id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_workday_length" CHECK ("users"."minutes_per_workday" BETWEEN 0 AND 1440);--> statement-breakpoint
-- A report stays as it was written. It may go only when its sprint is already gone.
CREATE FUNCTION refuse_sprint_report_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT FROM sprints WHERE id = OLD.sprint_id) THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'sprint_reports cannot be changed';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER sprint_reports_never_change
BEFORE UPDATE OR DELETE ON "sprint_reports"
FOR EACH ROW EXECUTE FUNCTION refuse_sprint_report_change();
