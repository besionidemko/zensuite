-- Adds time tracking: settings, holidays, timers, entries, weeks, corrections and report exports.
CREATE TYPE "public"."export_format" AS ENUM('xlsx', 'csv', 'pdf');--> statement-breakpoint
CREATE TYPE "public"."export_status" AS ENUM('waiting', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."week_start" AS ENUM('monday', 'saturday', 'sunday');--> statement-breakpoint
CREATE TYPE "public"."correction_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."timesheet_status" AS ENUM('draft', 'submitted', 'approved', 'rejected');--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'timesheet_due';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'timesheet_approved';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'timesheet_rejected';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'correction_approved';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'correction_rejected';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'approvals_waiting';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'export_ready';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'export_failed';--> statement-breakpoint
CREATE TABLE "report_exports" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"format" "export_format" NOT NULL,
	"report" jsonb NOT NULL,
	"status" "export_status" DEFAULT 'waiting' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"storage_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_exports_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
CREATE TABLE "holiday_calendars" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "holiday_calendars_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "holidays" (
	"calendar_id" uuid NOT NULL,
	"day" date NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "holidays_calendar_id_day_pk" PRIMARY KEY("calendar_id","day")
);
--> statement-breakpoint
CREATE TABLE "time_settings" (
	"is_only_row" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"week_starts_on" "week_start" DEFAULT 'monday' NOT NULL,
	"minutes_by_weekday" integer[] DEFAULT '{480,480,480,480,480,0,0}' NOT NULL,
	"overtime_after_minutes" integer DEFAULT 2400 NOT NULL,
	"is_billable_by_default" boolean DEFAULT true NOT NULL,
	"submission_due_days" smallint DEFAULT 1 NOT NULL,
	"holiday_calendar_id" uuid,
	"fallback_approver_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "time_settings_only_one_row" CHECK ("time_settings"."is_only_row"),
	CONSTRAINT "time_settings_working_hours" CHECK (cardinality("time_settings"."minutes_by_weekday") = 7 AND 0 <= ALL ("time_settings"."minutes_by_weekday") AND 1440 >= ALL ("time_settings"."minutes_by_weekday")),
	CONSTRAINT "time_settings_overtime" CHECK ("time_settings"."overtime_after_minutes" BETWEEN 0 AND 10080),
	CONSTRAINT "time_settings_due_days" CHECK ("time_settings"."submission_due_days" BETWEEN 0 AND 7)
);
--> statement-breakpoint
CREATE TABLE "work_schedules" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"minutes_by_weekday" integer[],
	"holiday_calendar_id" uuid,
	CONSTRAINT "work_schedules_working_hours" CHECK (cardinality("work_schedules"."minutes_by_weekday") = 7 AND 0 <= ALL ("work_schedules"."minutes_by_weekday") AND 1440 >= ALL ("work_schedules"."minutes_by_weekday"))
);
--> statement-breakpoint
CREATE TABLE "corrected_cells" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"correction_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"task_id" uuid,
	"is_billable" boolean NOT NULL,
	"day" date NOT NULL,
	"minutes_before" integer NOT NULL,
	"minutes_after" integer NOT NULL,
	CONSTRAINT "corrected_cells_minutes_range" CHECK ("corrected_cells"."minutes_before" BETWEEN 0 AND 1440 AND "corrected_cells"."minutes_after" BETWEEN 0 AND 1440)
);
--> statement-breakpoint
CREATE TABLE "running_timers" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"task_id" uuid,
	"is_billable" boolean NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"started_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sent_reminders" (
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "sent_reminders_user_id_kind_day_pk" PRIMARY KEY("user_id","kind","day")
);
--> statement-breakpoint
CREATE TABLE "time_entries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"timesheet_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"task_id" uuid,
	"is_billable" boolean NOT NULL,
	"day" date NOT NULL,
	"minutes" integer NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	CONSTRAINT "time_entries_minutes_range" CHECK ("time_entries"."minutes" BETWEEN 1 AND 1440),
	CONSTRAINT "time_entries_end_after_start" CHECK ("time_entries"."ended_at" > "time_entries"."started_at"),
	CONSTRAINT "time_entries_both_ends_or_none" CHECK (("time_entries"."started_at" IS NULL) = ("time_entries"."ended_at" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "timesheet_corrections" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"timesheet_id" uuid NOT NULL,
	"status" "correction_status" DEFAULT 'pending' NOT NULL,
	"reason" text NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by" uuid,
	"comment" text DEFAULT '' NOT NULL,
	CONSTRAINT "timesheet_corrections_decided_by_someone" CHECK (("timesheet_corrections"."status" = 'pending') = ("timesheet_corrections"."decided_by" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "timesheets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_start" date NOT NULL,
	"status" timesheet_status DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"decided_by" uuid,
	"comment" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "timesheets_one_per_week" UNIQUE("user_id","week_start"),
	CONSTRAINT "timesheets_id_and_user" UNIQUE("id","user_id"),
	CONSTRAINT "timesheets_not_own_decision" CHECK ("timesheets"."decided_by" <> "timesheets"."user_id"),
	CONSTRAINT "timesheets_decided_by_someone" CHECK ("timesheets"."status" NOT IN ('approved', 'rejected') OR "timesheets"."decided_by" IS NOT NULL),
	CONSTRAINT "timesheets_rejected_with_comment" CHECK ("timesheets"."status" <> 'rejected' OR "timesheets"."comment" <> '')
);
--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_workday_length";--> statement-breakpoint
ALTER TABLE "notifications" ALTER COLUMN "task_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ALTER COLUMN "actor_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "week_start" date;--> statement-breakpoint
ALTER TABLE "report_exports" ADD CONSTRAINT "report_exports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holidays" ADD CONSTRAINT "holidays_calendar_id_holiday_calendars_id_fk" FOREIGN KEY ("calendar_id") REFERENCES "public"."holiday_calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_settings" ADD CONSTRAINT "time_settings_holiday_calendar_id_holiday_calendars_id_fk" FOREIGN KEY ("holiday_calendar_id") REFERENCES "public"."holiday_calendars"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_settings" ADD CONSTRAINT "time_settings_fallback_approver_id_users_id_fk" FOREIGN KEY ("fallback_approver_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_schedules" ADD CONSTRAINT "work_schedules_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_schedules" ADD CONSTRAINT "work_schedules_holiday_calendar_id_holiday_calendars_id_fk" FOREIGN KEY ("holiday_calendar_id") REFERENCES "public"."holiday_calendars"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "corrected_cells" ADD CONSTRAINT "corrected_cells_correction_id_timesheet_corrections_id_fk" FOREIGN KEY ("correction_id") REFERENCES "public"."timesheet_corrections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "corrected_cells" ADD CONSTRAINT "corrected_cells_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "corrected_cells" ADD CONSTRAINT "corrected_cells_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "running_timers" ADD CONSTRAINT "running_timers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "running_timers" ADD CONSTRAINT "running_timers_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "running_timers" ADD CONSTRAINT "running_timers_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sent_reminders" ADD CONSTRAINT "sent_reminders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_belong_to_week_of_person" FOREIGN KEY ("timesheet_id","user_id") REFERENCES "public"."timesheets"("id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timesheet_corrections" ADD CONSTRAINT "timesheet_corrections_timesheet_id_timesheets_id_fk" FOREIGN KEY ("timesheet_id") REFERENCES "public"."timesheets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timesheet_corrections" ADD CONSTRAINT "timesheet_corrections_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timesheets" ADD CONSTRAINT "timesheets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timesheets" ADD CONSTRAINT "timesheets_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "report_exports_user_index" ON "report_exports" USING btree ("user_id","id");--> statement-breakpoint
CREATE INDEX "report_exports_waiting_index" ON "report_exports" USING btree ("id") WHERE "report_exports"."status" = 'waiting';--> statement-breakpoint
CREATE INDEX "corrected_cells_correction_index" ON "corrected_cells" USING btree ("correction_id");--> statement-breakpoint
CREATE INDEX "corrected_cells_project_index" ON "corrected_cells" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "corrected_cells_task_index" ON "corrected_cells" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "running_timers_project_index" ON "running_timers" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "running_timers_task_index" ON "running_timers" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "time_entries_timesheet_index" ON "time_entries" USING btree ("timesheet_id");--> statement-breakpoint
CREATE INDEX "time_entries_user_day_index" ON "time_entries" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "time_entries_task_index" ON "time_entries" USING btree ("task_id","day");--> statement-breakpoint
CREATE INDEX "time_entries_project_index" ON "time_entries" USING btree ("project_id","day");--> statement-breakpoint
CREATE INDEX "time_entries_report_index" ON "time_entries" USING btree ("day","user_id","project_id","task_id","is_billable","minutes");--> statement-breakpoint
CREATE INDEX "timesheet_corrections_timesheet_index" ON "timesheet_corrections" USING btree ("timesheet_id");--> statement-breakpoint
CREATE UNIQUE INDEX "timesheet_corrections_one_pending" ON "timesheet_corrections" USING btree ("timesheet_id") WHERE "timesheet_corrections"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "timesheets_submitted_index" ON "timesheets" USING btree ("user_id") WHERE "timesheets"."status" = 'submitted';--> statement-breakpoint
INSERT INTO "time_settings" DEFAULT VALUES;--> statement-breakpoint
-- Working hours move from the person to their schedule. Only those who differ need one.
INSERT INTO "work_schedules" ("user_id", "minutes_by_weekday")
SELECT id, array_fill(minutes_per_workday, ARRAY[5]) || ARRAY[0, 0] FROM "users"
WHERE minutes_per_workday <> 480;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "minutes_per_workday";--> statement-breakpoint
-- One person cannot have been timed twice at the same moment.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_timers_do_not_overlap"
EXCLUDE USING gist ("user_id" WITH =, tstzrange("started_at", "ended_at") WITH &&)
WHERE ("started_at" IS NOT NULL);--> statement-breakpoint
-- A submitted or approved week is locked. Only the transaction that applies an approved
-- correction may change its entries, and it has to name the week.
CREATE FUNCTION refuse_locked_time_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  week uuid;
BEGIN
  FOREACH week IN ARRAY ARRAY[OLD.timesheet_id, NEW.timesheet_id] LOOP
    IF week::text IS DISTINCT FROM current_setting('zensuite.corrected_timesheet', true)
      AND EXISTS (
        SELECT FROM timesheets WHERE id = week AND status IN ('submitted', 'approved')
      ) THEN
      RAISE EXCEPTION 'The week of this time entry is locked';
    END IF;
  END LOOP;
  RETURN COALESCE(NEW, OLD);
END;
$$;
--> statement-breakpoint
CREATE TRIGGER time_entries_locked_with_their_week
BEFORE INSERT OR UPDATE OR DELETE ON "time_entries"
FOR EACH ROW EXECUTE FUNCTION refuse_locked_time_change();
