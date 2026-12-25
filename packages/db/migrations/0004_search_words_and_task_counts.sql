-- Remembers the words used in tasks for misspelled searches, and lets counts come from indexes alone.
CREATE TABLE "search_words" (
	"word" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
DROP INDEX "tasks_title_similarity_index";--> statement-breakpoint
DROP INDEX "attachments_task_index";--> statement-breakpoint
DROP INDEX "checklist_items_task_index";--> statement-breakpoint
DROP INDEX "comments_task_index";--> statement-breakpoint
DROP INDEX "tasks_project_rank_index";--> statement-breakpoint
CREATE INDEX "search_words_similarity_index" ON "search_words" USING gin ("word" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "attachments_task_index" ON "attachments" USING btree ("task_id","uploaded_at");--> statement-breakpoint
CREATE INDEX "checklist_items_task_index" ON "checklist_items" USING btree ("task_id","position","is_done");--> statement-breakpoint
CREATE INDEX "comments_task_index" ON "comments" USING btree ("task_id","id","deleted_at");--> statement-breakpoint
CREATE INDEX "tasks_project_rank_index" ON "tasks" USING btree ("project_id","rank","finished_at","deleted_at");--> statement-breakpoint
-- In alphabetical order, so that two changes adding the same words never wait for each other in turn.
CREATE FUNCTION remember_search_words() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.search_words (word)
  SELECT word FROM unnest(tsvector_to_array(NEW.search)) AS found (word)
  WHERE word ~ '^[[:alpha:]]{3,40}$'
  ORDER BY word
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END
$$;
--> statement-breakpoint
CREATE TRIGGER tasks_remember_search_words
AFTER INSERT OR UPDATE OF title, description_text ON tasks
FOR EACH ROW EXECUTE FUNCTION remember_search_words();
--> statement-breakpoint
INSERT INTO search_words (word)
SELECT DISTINCT word FROM tasks, unnest(tsvector_to_array(tasks.search)) AS found (word)
WHERE word ~ '^[[:alpha:]]{3,40}$'
ON CONFLICT DO NOTHING;
