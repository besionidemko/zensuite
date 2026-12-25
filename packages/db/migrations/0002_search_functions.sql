-- Extensions and functions for full-text and typo-tolerant search that ignores accents.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
-- Indexes need immutable functions. unaccent is one as long as its dictionary is named.
CREATE FUNCTION search_text(value text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT lower(public.unaccent('public.unaccent'::regdictionary, value)) $$;
--> statement-breakpoint
-- 'simple' keeps words as written, because texts are in English and Albanian.
CREATE FUNCTION task_search_vector(title text, body text) RETURNS tsvector
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
  SELECT setweight(to_tsvector('simple', public.search_text(title)), 'A')
    || setweight(to_tsvector('simple', public.search_text(body)), 'B')
$$;
